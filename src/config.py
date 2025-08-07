# src/config.py

# Segmentation thresholds
# These values are crucial for identifying move boundaries.
# START_THRESHOLD: The COM velocity must exceed this to begin a new move segment.
# STOP_THRESHOLD: The COM velocity must fall below this to end the current segment.
START_THRESHOLD = 0.5  # m/s
STOP_THRESHOLD = 0.2   # m/s

# MediaPipe Pose model complexity. 0=Light, 1=Full, 2=Heavy.
# Higher complexity can increase accuracy at the cost of performance.
MEDIAPIPE_MODEL_COMPLEXITY = 1

# Anatomical model for Center of Mass calculation.
# Maps joint names to their approximate percentage of total body mass.
# Based on standard human body mass distribution studies.
BODY_MASS_DISTRIBUTION = {
    "nose": 0.0,  # Typically not used for COM calculation
    "left_eye_inner": 0.0,
    "left_eye": 0.0,
    "left_eye_outer": 0.0,
    "right_eye_inner": 0.0,
    "right_eye": 0.0,
    "right_eye_outer": 0.0,
    "left_ear": 0.0,
    "right_ear": 0.0,
    "mouth_left": 0.0,
    "mouth_right": 0.0,
    "left_shoulder": 5.0,
    "right_shoulder": 5.0,
    "left_elbow": 1.6,
    "right_elbow": 1.6,
    "left_wrist": 0.6,
    "right_wrist": 0.6,
    "left_pinky": 0.1,
    "right_pinky": 0.1,
    "left_index": 0.1,
    "right_index": 0.1,
    "left_thumb": 0.2,
    "right_thumb": 0.2,
    "left_hip": 11.8,
    "right_hip": 11.8,
    "left_knee": 4.3,
    "right_knee": 4.3,
    "left_ankle": 1.4,
    "right_ankle": 1.4,
    "left_heel": 0.1,
    "right_heel": 0.1,
    "left_foot_index": 0.1,
    "right_foot_index": 0.1,
}
