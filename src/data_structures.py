# src/data_structures.py
from typing import List, Optional
from pydantic import BaseModel

class Joint(BaseModel):
    """
    Represents a single joint with its 3D coordinates and visibility.
    Coordinates are normalized to the image dimensions.
    """
    name: str
    x: float
    y: float
    z: float
    visibility: float

class Pose(BaseModel):
    """
    Represents the full set of 33 joints for a single person in a frame.
    """
    joints: List[Joint]

class FrameData(BaseModel):
    """
    Holds all the extracted information for a single frame in the video.
    """
    frame_number: int
    timestamp_ms: float
    pose: Optional[Pose] = None
    com_velocity: Optional[float] = None # Center of Mass velocity

class MoveSegment(BaseModel):
    """
    Represents a single, isolated move, defined by a start and end frame.
    """
    start_frame: int
    end_frame: int
    # Later, we can add more metadata here, like a generated GIF path.
