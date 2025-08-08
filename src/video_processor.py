# src/video_processor.py
import cv2
import mediapipe as mp
from typing import List
from src.data_structures import FrameData, Pose, Joint
from src.utils.logging_config import get_logger
import src.config as config

logger = get_logger(__name__)

class VideoProcessor:
    """
    Handles video loading, frame-by-frame processing, and pose extraction.
    """

    def __init__(self, video_path: str, dancer_height_m: float):
        """
        Initializes the VideoProcessor.

        Args:
            video_path: Path to the input video file.
            dancer_height_m: The height of the dancer in meters for scaling.
        """
        self.video_path = video_path
        self.dancer_height_m = dancer_height_m
        self.mp_pose = mp.solutions.pose
        self.pose_estimator = self.mp_pose.Pose(
            static_image_mode=False,
            model_complexity=config.MEDIAPIPE_MODEL_COMPLEXITY,
            enable_segmentation=True,
            min_detection_confidence=0.5,
            min_tracking_confidence=0.5
        )
        self.joint_names = list(self.mp_pose.PoseLandmark)

    def process_video(self) -> List[FrameData]:
        """
        Processes the entire video to extract pose data for each frame.

        Returns:
            A list of FrameData objects, one for each frame of the video.
        """
        cap = cv2.VideoCapture(self.video_path)
        if not cap.isOpened():
            logger.error(f"Error opening video file: {self.video_path}")
            return []

        frame_data_list: List[FrameData] = []
        frame_number = 0
        while cap.isOpened():
            success, frame = cap.read()
            if not success:
                break

            timestamp_ms = cap.get(cv2.CAP_PROP_POS_MSEC)

            # Convert the BGR image to RGB
            image_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)

            # Process the image and detect the pose
            results = self.pose_estimator.process(image_rgb)

            pose = None
            if results.pose_landmarks:
                joints = []
                for i, landmark in enumerate(results.pose_landmarks.landmark):
                    joint_name = self.joint_names[i].name.lower()
                    joints.append(Joint(
                        name=joint_name,
                        x=landmark.x,
                        y=landmark.y,
                        z=landmark.z,
                        visibility=landmark.visibility
                    ))
                pose = Pose(joints=joints)

            frame_data_list.append(
                FrameData(
                    frame_number=frame_number,
                    timestamp_ms=timestamp_ms,
                    pose=pose
                )
            )

            if frame_number % 100 == 0:
                logger.info(f"Processed frame {frame_number} at {timestamp_ms:.2f}ms")

            frame_number += 1

        cap.release()
        logger.info(f"Finished processing video. Total frames: {frame_number}")
        return frame_data_list
