// web/src/types.ts

// As per PRD, define the structure for our pose data
export interface Landmark {
  id: number;
  x: number;
  y: number;
  z: number;
  visibility: number;
}

export interface Frame {
  frame_id: number;
  timestamp: number;
  landmarks: Landmark[];
}