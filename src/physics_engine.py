# src/physics_engine.py
from typing import List
import numpy as np
from src.data_structures import FrameData
from src.utils.logging_config import get_logger
import src.config as config

logger = get_logger(__name__)

class PhysicsEngine:
    """
    Handles all physics-based calculations, including Center of Mass (COM)
    and its velocity.
    """

    def __init__(self, frame_data_list: List[FrameData]):
        """
        Initializes the PhysicsEngine.

        Args:
            frame_data_list: A list of FrameData objects from the VideoProcessor.
        """
        self.frame_data_list = frame_data_list
        # The distribution from config adds up to ~50%. We need to normalize it.
        total_mass_percentage = sum(config.BODY_MASS_DISTRIBUTION.values())
        self.normalized_mass_distribution = {
            k: v / total_mass_percentage for k, v in config.BODY_MASS_DISTRIBUTION.items()
        }

    def calculate_com_for_frame(self, frame_data: FrameData) -> np.ndarray:
        """Calculates the Center of Mass for a single frame."""
        if not frame_data.pose:
            return None

        com = np.zeros(3) # x, y, z
        total_mass = 0
        for joint in frame_data.pose.joints:
            mass = self.normalized_mass_distribution.get(joint.name.lower(), 0)
            if mass > 0:
                com += np.array([joint.x, joint.y, joint.z]) * mass
                total_mass += mass

        return com / total_mass if total_mass > 0 else None


    def run_calculations(self) -> List[FrameData]:
        """
        Calculates the COM and its velocity for the entire list of frames.

        Returns:
            The updated list of FrameData objects with physics data populated.
        """
        logger.info("Starting physics calculations...")

        com_positions = []
        for frame_data in self.frame_data_list:
            com = self.calculate_com_for_frame(frame_data)
            com_positions.append(com)

        for i in range(1, len(self.frame_data_list)):
            if com_positions[i] is not None and com_positions[i-1] is not None:
                prev_frame = self.frame_data_list[i-1]
                curr_frame = self.frame_data_list[i]

                time_delta_s = (curr_frame.timestamp_ms - prev_frame.timestamp_ms) / 1000.0
                if time_delta_s > 0:
                    velocity = np.linalg.norm(com_positions[i] - com_positions[i-1]) / time_delta_s
                    curr_frame.com_velocity = velocity

        logger.info("Finished physics calculations.")
        return self.frame_data_list
