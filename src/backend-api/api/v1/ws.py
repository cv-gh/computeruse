from fastapi import APIRouter, HTTPException, Depends, WebSocket
from typing import List
from services.vm_service import get_all_vms, update_vm_in_use, get_vm_by_name
import websockets
import asyncio
from agent.remote_computer import RemoteComputer
from session.user_session import UserSession
from state.state import State
from typing import Dict
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
import logging
import asyncio
import openai
import os
from models.models_pyautogui import ClickData, DragPath, KeypressData, MoveData, Point, ScrollData, TypeData, WaitData


router = APIRouter()

active_connections: dict[str, WebSocket] = {}
user_sessions: Dict[str, UserSession] = {}

client = openai.AzureOpenAI(
            azure_endpoint=os.getenv("AZURE_OPENAI_ENDPOINT"),
            api_key=os.getenv("AZURE_OPENAI_API_KEY"),
            api_version="2025-03-01-preview")
model = "computer-use-preview"
computer = RemoteComputer("http://localhost:9080")


@router.get("/test")
async def remotetest():
    remote = RemoteComputer("http://10.0.0.4:8000")
    await remote.move(200, 300)
    await remote.click(200, 300)
    await remote.type("Hello async remote!")
    await asyncio.sleep(2)
    screenshot_bytes = await remote.screenshot()

    with open("remote_async_screenshot.png", "wb") as f:
        f.write(screenshot_bytes)

    await remote.close()

@router.websocket("/usr/{username}")
async def websocket_endpoint(websocket: WebSocket, username: str):
    await websocket.accept()

    if username not in user_sessions:
        session = UserSession(
            username=username,
            websocket=websocket,
            client=client,
            model=model,  # Replace with your actual model
            base_url=get_remote_ws_uri(username),
        )
        user_sessions[username] = session
    else:
        session = user_sessions[username]
        session.websocket = websocket  # update connection

    disconnect_status = await session.handle_messages()
    if disconnect_status == "disconnected":
        del user_sessions[username]
    
    active_connections[username] = websocket

    # try:
    #     # remote_ws = await websockets.connect(remote_uri)
    #     print(f"username: {username} with remote {remote_uri}")
    # except Exception as e:
    #     await websocket.send_text(f"Failed to connect to remote: {e}")
    #     await websocket.close()
    #     return


    async def client_to_remote():
        while True:
            try:
                data = await websocket.receive_text()
                print(data)
                if not data:
                    print(f"string is empty")
                else:
                    print(f"data: {data}")

                # route = await router.get_route(username)
                # if route.remote_ws.closed:
                #     await router.reconnect_remote(username)
                # await route.remote_ws.send(data)
            except Exception as e:
                logging.error(f"[{username}] C2R error: {e}")
                break

    # async def remote_to_client():
    #     while True:
    #         try:
    #             route = await router.get_route(username)
    #             msg = await route.remote_ws.recv()
    #             await route.client_ws.send_text(msg)
    #         except Exception as e:
    #             logging.error(f"[{username}] R2C error: {e}")
    #             break

    try:
        # await asyncio.gather(client_to_remote(), remote_to_client())
        await asyncio.gather(client_to_remote())
    except WebSocketDisconnect:
        logging.info(f"[{username}] WebSocket disconnected")
    finally:
        await router.remove_route(username)

def get_remote_ws_uri(username: str) -> str:
    return f"ws://10.0.0.4:8000/socket/{username}"