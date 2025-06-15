from typing import Optional
from pydantic import BaseModel

class VM(BaseModel):
    name: str
    ip_address: str
    port: int
    in_use: bool
    used_by: Optional[str] = None
    desc: Optional[str] = None

class UpdateInUseRequest(BaseModel):
    In_Use: bool
    username: Optional[str] = None


