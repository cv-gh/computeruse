# Schemas
from typing import List, Literal
from pydantic import BaseModel


class Point(BaseModel):
    x: int
    y: int

class ClickData(Point):
    button: Literal["left", "right", "middle", "wheel"] = "left"

class ScrollData(Point):
    scroll_x: int
    scroll_y: int

class TypeData(BaseModel):
    text: str

class WaitData(BaseModel):
    ms: int = 1000

class MoveData(Point):
    pass

class KeypressData(BaseModel):
    keys: List[str]

class DragPath(BaseModel):
    path: List[Point]