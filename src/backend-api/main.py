from typing import Dict
import argparse
import uvicorn
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
import logging
from fastapi import FastAPI
from state.state import State
from pydantic import BaseModel
from typing import List

from core.logging import setup_logging
setup_logging(log_level="DEBUG")  # or load from config/env

from dotenv import load_dotenv
load_dotenv()  # take environment variables

logger = logging.getLogger(__name__)
myapp = FastAPI(title = "Computer Use APIs")

from fastapi.middleware.cors import CORSMiddleware

myapp.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:4200"],  # or ["*"] for all origins (not recommended for production)
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

from api.v1 import vms
from api.v1 import ws
from api.v1 import healthz
from api.v1 import remote

myapp.include_router(vms.router, prefix="/api/v1/vm", tags=["VMs"])
myapp.include_router(ws.router, prefix="/api/v1/ws", tags=["WebSocket"])
myapp.include_router(healthz.router, prefix="/api/v1", tags=["Health Check"])
myapp.include_router(remote.router, prefix="/api/v1", tags=["Remote Desktop"])

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--model", dest="model", default="computer-use-preview")
    parser.add_argument("--endpoint", default="azure", help="The endpoint to use, either openai or azure")
    parser.add_argument("--autoplay", dest="autoplay", help="Autoplay VM actions without confirmation, only pause when the turn ends", action="store_true", default=True)
    parser.add_argument("--environment", dest="environment", default="linux")
    parser.add_argument("--vm-address", dest="vm_address", help="The address of the VM to use", type=str, default=None)
    args = parser.parse_args()
    uvicorn.run("main:myapp", host="0.0.0.0", port=8000, reload=True)