import httpx
import base64
from typing import List, Tuple
from httpx._config import Timeout


class RemoteComputer:
    """Async client interface to control a remote machine via REST API."""


    def __init__(self, base_url: str):
        self.base_url = base_url.rstrip("/")
        self.client = httpx.AsyncClient(
        timeout=Timeout(60.0),
        limits=httpx.Limits(max_connections=100)
)

    async def dimensions(self) -> bytes:
        response = await self.client.get(f"{self.base_url}/dimensions")
        response.raise_for_status()
        dimensions = response.json()["dimensions"]
        return dimensions
    
    async def environment(self) -> bytes:
        response = await self.client.get(f"{self.base_url}/environment")
        response.raise_for_status()
        environment = response.json()["environment"]
        return environment

    async def screenshot(self) -> bytes:
        response = await self.client.get(f"{self.base_url}/screenshot")
        response.raise_for_status()
        image_b64 = response.json()["screenshot"]
        return base64.b64decode(image_b64)
    
    async def screenshot_base64(self) -> str:
        response = await self.client.get(f"{self.base_url}/screenshot")
        response.raise_for_status()
        image_b64 = response.json()["screenshot"]
        return image_b64

    async def click(self, x: int, y: int, button: str = "left") -> None:
        response = await self.client.post(
            f"{self.base_url}/click", json={"x": x, "y": y, "button": button}
        )
        response.raise_for_status()

    async def double_click(self, x: int, y: int) -> None:
        response = await self.client.post(
            f"{self.base_url}/double-click", json={"x": x, "y": y}
        )
        response.raise_for_status()

    async def scroll(self, x: int, y: int, scroll_x: int, scroll_y: int) -> None:
        response = await self.client.post(
            f"{self.base_url}/scroll",
            json={"x": x, "y": y, "scroll_x": scroll_x, "scroll_y": scroll_y},
        )
        response.raise_for_status()

    async def type(self, text: str) -> None:
        response = await self.client.post(f"{self.base_url}/type", json={"text": text})
        response.raise_for_status()

    async def wait(self, ms: int = 1000) -> None:
        response = await self.client.post(f"{self.base_url}/wait", json={"ms": ms})
        response.raise_for_status()

    async def move(self, x: int, y: int) -> None:
        response = await self.client.post(f"{self.base_url}/move", json={"x": x, "y": y})
        response.raise_for_status()

    async def keypress(self, keys: List[str]) -> None:
        response = await self.client.post(f"{self.base_url}/keypress", json={"keys": keys})
        response.raise_for_status()

    async def drag(self, path: List[dict]) -> None:
        response = await self.client.post(
                    f"{self.base_url}/drag",
                    json={"path": [{"x": p.x, "y": p.y} for p in path]}
                )
        # response = await self.client.post(f"{self.base_url}/drag", json={"path": path})
        response.raise_for_status()


    async def close(self):
        await self.client.aclose()