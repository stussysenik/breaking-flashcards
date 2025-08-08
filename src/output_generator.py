# src/output_generator.py
import cv2
import os
import json
import numpy as np
import subprocess
import shutil
from typing import List
from src.data_structures import MoveSegment, FrameData
from src.utils.logging_config import get_logger
import mediapipe as mp
from mediapipe.framework.formats import landmark_pb2

logger = get_logger(__name__)
mp_drawing = mp.solutions.drawing_utils
mp_pose = mp.solutions.pose

# Mapping from our Joint names to MediaPipe landmark IDs
# This is crucial for the JSON output.
# You can find the official mapping here: https://google.github.io/mediapipe/solutions/pose.html
LANDMARK_MAP = {
    "nose": 0, "left_eye_inner": 1, "left_eye": 2, "left_eye_outer": 3,
    "right_eye_inner": 4, "right_eye": 5, "right_eye_outer": 6,
    "left_ear": 7, "right_ear": 8, "mouth_left": 9, "mouth_right": 10,
    "left_shoulder": 11, "right_shoulder": 12, "left_elbow": 13, "right_elbow": 14,
    "left_wrist": 15, "right_wrist": 16, "left_pinky": 17, "right_pinky": 18,
    "left_index": 19, "right_index": 20, "left_thumb": 21, "right_thumb": 22,
    "left_hip": 23, "right_hip": 24, "left_knee": 25, "right_knee": 26,
    "left_ankle": 27, "right_ankle": 28, "left_heel": 29, "right_heel": 30,
    "left_foot_index": 31, "right_foot_index": 32
}

class OutputGenerator:
    """
    Generates output assets, such as segmented video clips.
    """

    def __init__(self, video_path: str, segments: List[MoveSegment], frame_data: List[FrameData], output_dir: str = "output"):
        """
        Initializes the OutputGenerator.

        Args:
            video_path: The path to the original input video.
            segments: A list of MoveSegment objects to generate clips for.
            frame_data: The list of FrameData containing pose information.
            output_dir: The directory to save the generated clips.
        """
        self.video_path = video_path
        self.segments = segments
        self.frame_data = frame_data
        self.output_dir = output_dir
        if not os.path.exists(self.output_dir):
            os.makedirs(self.output_dir)

    def generate_pose_json(self, output_filename: str = "pose.json"):
        """
        Generates a JSON file containing the pose data for all frames,
        conforming to the structure specified in PRD-2.

        Args:
            output_filename: The name of the output JSON file.
        """
        logger.info(f"Generating pose data JSON file: {output_filename}")

        output_data = []
        for frame in self.frame_data:
            if frame.pose:
                landmarks_data = []
                for joint in frame.pose.joints:
                    landmark_id = LANDMARK_MAP.get(joint.name)
                    if landmark_id is None:
                        logger.warning(f"Could not find landmark ID for joint: {joint.name}")
                        continue

                    landmarks_data.append({
                        "id": landmark_id,
                        "x": joint.x,
                        "y": joint.y,
                        "z": joint.z,
                        "visibility": joint.visibility
                    })

                output_data.append({
                    "frame_id": frame.frame_number,
                    "timestamp": frame.timestamp_ms / 1000.0,  # Convert ms to seconds
                    "landmarks": landmarks_data
                })

        output_path = os.path.join(self.output_dir, output_filename)
        try:
            with open(output_path, 'w') as f:
                json.dump(output_data, f, indent=2)
            logger.info(f"Successfully saved pose data to {output_path}")
        except IOError as e:
            logger.error(f"Failed to write JSON file to {output_path}: {e}")


    def generate_video_clips(self, white_background: bool = False, output_override_dir: str = None) -> List[str]:
        """
        Creates a video clip for each identified move segment.

        Args:
            white_background: If True, draw skeleton on a white background.
            output_override_dir: If provided, save clips to this directory instead of the default.

        Returns:
            A list of paths to the generated video files.
        """
        target_dir = output_override_dir if output_override_dir else self.output_dir
        if not os.path.exists(target_dir):
            os.makedirs(target_dir)

        logger.info(f"Starting to generate {len(self.segments)} video clips in '{target_dir}'...")
        generated_files = []

        for i, segment in enumerate(self.segments):
            cap = cv2.VideoCapture(self.video_path)
            if not cap.isOpened():
                logger.error(f"Could not open video source: {self.video_path}")
                return []

            # Get video properties
            fps = cap.get(cv2.CAP_PROP_FPS)
            width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
            height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
            fourcc = cv2.VideoWriter_fourcc(*'mp4v')

            output_filename = os.path.join(target_dir, f"segment_{i+1:03d}_frames_{segment.start_frame}-{segment.end_frame}.mp4")
            out = cv2.VideoWriter(output_filename, fourcc, fps, (width, height))
            generated_files.append(output_filename)

            logger.info(f"Creating clip for segment {i+1}: Frames {segment.start_frame} to {segment.end_frame}")

            # Set the starting frame
            cap.set(cv2.CAP_PROP_POS_FRAMES, segment.start_frame)

            current_frame_pos = segment.start_frame
            while current_frame_pos <= segment.end_frame:
                success, frame = cap.read()
                if not success:
                    break

                if white_background:
                    frame = np.full((height, width, 3), 255, dtype=np.uint8)

                # Get the corresponding pose data
                pose_data = self.frame_data[current_frame_pos].pose
                if pose_data:
                    # Convert pose data back to MediaPipe's format for drawing
                    landmarks = pose_data.dict()['joints']
                    pose_landmarks_proto = landmark_pb2.NormalizedLandmarkList()
                    pose_landmarks_proto.landmark.extend([
                        landmark_pb2.NormalizedLandmark(x=lm['x'], y=lm['y'], z=lm['z'], visibility=lm['visibility']) for lm in landmarks
                    ])

                    # Draw the pose skeleton on the frame
                    mp_drawing.draw_landmarks(
                        frame,
                        pose_landmarks_proto,
                        mp_pose.POSE_CONNECTIONS,
                        landmark_drawing_spec=mp_drawing.DrawingSpec(color=(245,117,66), thickness=2, circle_radius=2),
                        connection_drawing_spec=mp_drawing.DrawingSpec(color=(245,66,230), thickness=2, circle_radius=2)
                    )

                out.write(frame)
                current_frame_pos += 1

            cap.release()
            out.release()
            logger.info(f"Successfully saved clip: {output_filename}")

        logger.info("Finished generating video clips.")
        return generated_files

    def generate_combined_video(self, final_video_name: str = "combined_moves.mp4"):
        """
        Creates a single video file by concatenating all segments,
        with each segment having a white background and skeleton overlay.
        """
        logger.info("Starting combined video generation with white background...")
        temp_dir = os.path.join(self.output_dir, "temp_segments_for_concat")

        # Generate individual clips in a temporary directory
        segment_paths = self.generate_video_clips(white_background=True, output_override_dir=temp_dir)

        if not segment_paths:
            logger.error("No segment clips were generated, cannot create combined video.")
            return

        # Create the file list for ffmpeg
        list_file_path = os.path.join(temp_dir, "mylist.txt")
        with open(list_file_path, "w") as f:
            for path in segment_paths:
                f.write(f"file '{os.path.abspath(path)}'\n")

        # Run ffmpeg to concatenate
        final_output_path = os.path.join(self.output_dir, final_video_name)
        if os.path.exists(final_output_path):
            os.remove(final_output_path)

        ffmpeg_command = f"ffmpeg -f concat -safe 0 -i \"{list_file_path}\" -c copy \"{final_output_path}\""

        logger.info(f"Running FFmpeg to combine clips...")
        process = subprocess.run(ffmpeg_command, shell=True, capture_output=True, text=True)

        if process.returncode != 0:
            logger.error(f"FFmpeg failed to concatenate videos. Error: {process.stderr}")
        else:
            logger.info(f"Successfully created combined video: {final_output_path}")

        # Clean up temporary directory
        logger.info("Cleaning up temporary segment files...")
        shutil.rmtree(temp_dir)
        logger.info("Cleanup complete.")
