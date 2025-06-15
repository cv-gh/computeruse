import os
import re
import logging
from fastapi import APIRouter, WebSocket
from fastapi.websockets import WebSocketDisconnect, WebSocketState
import websockets
import asyncio
router = APIRouter()

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

BACKEND_PORT = int(os.getenv("BACKEND_PORT", "6080"))
DASH_IP_RE   = re.compile(r"^([0-9]{1,3}-){3}[0-9]{1,3}$")

@router.websocket("/remote/{full_path:path}")
async def proxy_ws(client_ws: WebSocket, full_path: str):
    parsed = parse_dash_ip("/" + full_path)
    if not parsed:
        # Only try to close if not already closed
        if client_ws.application_state != WebSocketState.DISCONNECTED:
            await client_ws.close(code=4404)
        return

    ip, backend_path = parsed
    target = f"ws://{ip}:{BACKEND_PORT}{backend_path}"
    requested = client_ws.headers.get("sec-websocket-protocol")
    # choose first protocol if any were offered
    subprotocols = [p.strip() for p in requested.split(",")] if requested else []
    chosen = subprotocols[0] if subprotocols else None

    await client_ws.accept(subprotocol=chosen)
    

    logger.info(f"Proxying WebSocket from {client_ws.client.host} to {target}")

    # Only accept the connection if it's not already connected
    if client_ws.application_state == WebSocketState.CONNECTING:
        await client_ws.accept()

    try:
        # Connect to the backend WebSocket server with specific subprotocols for VNC
        # The 'binary' subprotocol is what noVNC expects
        async with websockets.connect(
            target, 
            subprotocols=subprotocols,
            ping_interval=None,  # Disable ping/pong to allow VNC protocol to work
            max_size=None  # No limit on message size
        ) as backend_ws:
            await asyncio.gather(
                forward_client_to_backend(client_ws, backend_ws),
                forward_backend_to_client(backend_ws, client_ws)
            )
    except websockets.exceptions.ConnectionClosed as e:
        logger.info(f"WebSocket connection closed: {e}")
    except Exception as e:
        logger.error(f"WebSocket proxy error: {e}")
    finally:
        # Ensure the client connection is closed if not already
        if client_ws.application_state != WebSocketState.DISCONNECTED:
            try:
                await client_ws.close()
            except RuntimeError:
                # Connection already closed
                pass


async def forward_client_to_backend(client_ws: WebSocket, backend_ws):
    """Forward messages from client to backend server"""
    try:
        while True:
            message = await client_ws.receive()
            if message["type"] == "websocket.disconnect":
                break
            
            # Forward the message to the VNC server
            if "text" in message:
                # logger.debug(f"Forwarding text message: {message['text'][:50]}...")
                await backend_ws.send(message["text"])
            elif "bytes" in message:
                # logger.debug(f"Forwarding binary message: {len(message['bytes'])} bytes")
                await backend_ws.send(message["bytes"])
    except WebSocketDisconnect:
        logger.info("Client disconnected")
    except Exception as e:
        logger.error(f"Error in client to backend forwarding: {e}")


async def forward_backend_to_client(backend_ws, client_ws: WebSocket):
    """Forward messages from backend server to client"""
    try:
        async for message in backend_ws:
            # Forward the message to the browser client
            if isinstance(message, str):
                # logger.debug(f"Forwarding text response: {message[:50]}...")
                await client_ws.send_text(message)
            else:
                # logger.debug(f"Forwarding binary response: {len(message)} bytes")
                await client_ws.send_bytes(message)
    except Exception as e:
        logger.error(f"Error in backend to client forwarding: {e}")


def parse_dash_ip(path: str):
    """
    /10-0-1-4/foo  ➜  ("10.0.1.4", "/foo")
    Returns None if the first segment is not a dash‑IP.
    """
    if not path.startswith("/"):
        return None
    parts = path.lstrip("/").split("/", 1)
    dash = parts[0]
    if not DASH_IP_RE.match(dash):
        return None
    dotted = dash.replace("-", ".")
    if any(int(o) > 255 for o in dotted.split(".")):
        return None
    rest = "/" + parts[1] if len(parts) == 2 else "/"
    return dotted, rest