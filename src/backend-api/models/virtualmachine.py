from typing import Optional
from pydantic import BaseModel

class VM(BaseModel):
    name: str
    ip_address: str
    port: int
    in_use: bool
    desc: Optional[str] = None

class UpdateInUseRequest(BaseModel):
    In_Use: bool


