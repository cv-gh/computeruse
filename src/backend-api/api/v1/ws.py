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
import base64

router = APIRouter()

active_connections: dict[str, WebSocket] = {}
user_sessions: Dict[str, UserSession] = {}

client = openai.AzureOpenAI(
            azure_endpoint=os.getenv("AZURE_OPENAI_ENDPOINT"),
            api_key=os.getenv("AZURE_OPENAI_API_KEY"),
            api_version="2025-03-01-preview")
model = "computer-use-preview"

@router.get("/test/{username}/{IP}")
async def remotetest(username: str, IP: str):
       # // convert IP from 10-10-10-1 to 10.10.10.1   
    IP = IP.replace("-", ".")
    remote = RemoteComputer(f"http://{IP}:8000")
    await remote.move(200, 300)
    await remote.click(200, 300)
    await remote.type("Hello async remote!")
    await asyncio.sleep(2)
    screenshot_bytes = await remote.screenshot()

    with open("remote_async_screenshot.png", "wb") as f:
        f.write(screenshot_bytes)

    await remote.close()

@router.websocket("/{username}/{IP}")
async def websocket_endpoint(websocket: WebSocket, username: str, IP: str):
    await websocket.accept()

    IP = IP.replace("-", ".")

    if f"{username}-{IP}" not in user_sessions:
        session = UserSession(
            username=f"{username}-{IP}",
            websocket=websocket,
            client=client,
            model=model,  # Replace with your actual model
            base_url= f"http://{IP}:8000",
        )
        user_sessions[f"{username}-{IP}"] = session
    else:
        session = user_sessions[f"{username}-{IP}"]
        session.websocket = websocket  # update connection

    disconnect_status = await session.handle_messages()
    if disconnect_status == "disconnected":
        del user_sessions[f"{username}-{IP}"]

    active_connections[f"{username}-{IP}"] = websocket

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
