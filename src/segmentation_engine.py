# src/segmentation_engine.py
from typing import List
from src.data_structures import FrameData, MoveSegment
from src.utils.logging_config import get_logger
import src.config as config

logger = get_logger(__name__)

class SegmentationEngine:
    """
    Identifies move segments from frame data based on COM velocity.
    """

    def __init__(self, frame_data_list: List[FrameData]):
        """
        Initializes the SegmentationEngine.

        Args:
            frame_data_list: A list of FrameData objects with physics data.
        """
        self.frame_data_list = frame_data_list
        self.start_threshold = config.START_THRESHOLD
        self.stop_threshold = config.STOP_THRESHOLD

    def find_move_segments(self) -> List[MoveSegment]:
        """
        Analyzes COM velocity to find start and end points of moves.

        Returns:
            A list of MoveSegment objects, each representing a distinct move.
        """
        logger.info("Starting move segmentation...")
        segments = []
        in_move = False
        start_frame = 0

        for i, frame_data in enumerate(self.frame_data_list):
            velocity = frame_data.com_velocity

            if velocity is None:
                continue

            if not in_move and velocity > self.start_threshold:
                # Start of a new move
                in_move = True
                start_frame = i
                logger.info(f"Move started at frame {start_frame}, velocity: {velocity:.2f}")

            elif in_move and velocity < self.stop_threshold:
                # End of the current move
                in_move = False
                end_frame = i
                segments.append(MoveSegment(start_frame=start_frame, end_frame=end_frame))
                logger.info(f"Move ended at frame {end_frame}, velocity: {velocity:.2f}. Segment length: {end_frame - start_frame} frames.")

        # If the video ends while still in a move, close the last segment.
        if in_move:
            end_frame = len(self.frame_data_list) - 1
            segments.append(MoveSegment(start_frame=start_frame, end_frame=end_frame))
            logger.info(f"Final move segment closed at end of video, frame {end_frame}.")

        logger.info(f"Finished move segmentation. Found {len(segments)} segments.")
        return segments
