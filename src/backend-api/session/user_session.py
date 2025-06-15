from fastapi import WebSocket, WebSocketDisconnect
import logging
from agent.computer_use_agent import ComputerUseAgent
from agent.remote_computer import RemoteComputer

logger = logging.getLogger(__name__)

class UserSession:
    def __init__(self, username: str, websocket: WebSocket, client, model: str, base_url: str ):
        self.username = username
        self.websocket = websocket
        self.agent = ComputerUseAgent(
            client=client,
            model=model,
            computer=self.create_computer(base_url)
            # state=state
        )

    def create_computer(self, base_url: str):
        return RemoteComputer(base_url)
       

    async def handle_messages(self):
        try:
            while True:
                user_message = await self.websocket.receive_text()
                print(f"text received: {user_message}")
                await self.agent.start_task(user_message)
                while True:
                    user_message = None
                    if self.agent.requires_consent and not True: #and not args.autoplay:
                        await self.websocket.send_text("Press Enter to run computer tool...")
                        break
                    elif self.agent.pending_safety_checks: #and not args.autoplay:
                        await self.websocket.send_text(f"Press Enter to acknowledge the following safety checks: {self.agent.pending_safety_checks}...")
                        break
                    elif self.agent.requires_user_input:
                        if self.agent.state.message:
                            logger.info("Agent message : " + self.agent.state.message)
                            await self.websocket.send_text(f"Agent message: {self.agent.state.message}")
                        # user_message = input("User: ")
                        user_message = await self.websocket.receive_text()
                        if user_message.strip():
                            await self.agent.continue_task(user_message)
                            # await self.websocket.send_text(f"Agent message: Continue")
                    else:
                        await self.agent.continue_task(user_message)
                        # await self.websocket.send_text(f"Agent message: Continue")

                    if user_message:
                        await self.websocket.send_text(f"User: {user_message}")
                    if self.agent.state.message:
                        await self.websocket.send_text(f"Agent State Message: {self.agent.state.message}")
                    if self.agent.message:
                        await self.websocket.send_text(f"Agent: {self.agent.message}")

                    if self.agent.reasoning_summary:
                        await self.websocket.send_text(f"Action: {self.agent.reasoning_summary}")
                    if self.agent.message:
                        await self.websocket.send_text(f"Agent: {self.agent.message}")
                        logger.info(f"Agent: {self.agent.message}")
                        await self.websocket.send_text(f"")

                    if not self.agent.requires_user_input and not self.agent.requires_consent and not self.agent.pending_safety_checks:
                        break
        except WebSocketDisconnect:
            return "disconnected"

    async def send(self, message: str):
        await self.websocket.send_text(message)

    async def close(self):
        await self.websocket.close()
