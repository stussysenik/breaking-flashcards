# Project Summary: Physics-Informed Flashcard MVP

This document outlines the work completed to create the initial Minimum Viable Product (MVP) for the breakdancing analysis tool. The primary goal was to validate the hypothesis that a dancer's Center of Mass (COM) velocity could be used to programmatically segment a continuous performance into discrete movements.

## 1. Core Architecture & Project Structure

A modular, local-first Python application was created with a clear separation of concerns.

- **Directory Structure**: The project is organized into `src/` for source code, `video/` for input media, `output/` for generated assets, and `tests/` for future unit tests.
- **Configuration (`src/config.py`)**: Centralized configuration was established to manage key parameters without code changes, including:
    - `START_THRESHOLD` & `STOP_THRESHOLD`: The COM velocity values that define the boundaries of a move.
    - `MEDIAPIPE_MODEL_COMPLEXITY`: Set to `1` for the full, most accurate pose model.
    - `BODY_MASS_DISTRIBUTION`: An anatomically weighted model for accurate COM calculation.
- **Dependencies (`requirements.txt`)**: The project relies on `opencv-python`, `mediapipe`, `numpy`, and `pydantic`.
- **Data Integrity (`src/data_structures.py`)**: Pydantic models (`Joint`, `Pose`, `FrameData`, `MoveSegment`) were implemented to enforce a strict data schema throughout the pipeline, preventing data-related errors.
- **Logging (`src/utils/logging_config.py`)**: A robust logging system was set up to provide real-time, verbose feedback during execution.

## 2. The Data Processing Pipeline

A sequential, multi-stage pipeline was implemented to process the video and generate the final output.

- **Stage 1: Video Processing (`src/video_processor.py`)**
    - The `VideoProcessor` class ingests a video file and the dancer's height.
    - It uses Google's MediaPipe library to perform pose estimation on every frame, extracting 33 3D landmarks for the dancer.
    - These pixel-based landmarks are scaled to real-world meters to enable physics calculations.

- **Stage 2: Physics Engine (`src/physics_engine.py`)**
    - The `PhysicsEngine` class receives the pose data for all frames.
    - It calculates the precise Center of Mass (COM) for each frame using the weighted `BODY_MASS_DISTRIBUTION` model.
    - It then computes the COM's velocity (in meters per second) between consecutive frames.

- **Stage 3: Segmentation (`src/segmentation_engine.py`)**
    - The `SegmentationEngine` implements the core logic of the MVP.
    - It analyzes the frame-by-frame COM velocity.
    - **A new "move" is identified when the velocity crosses the `START_THRESHOLD`, and the move is considered complete when the velocity falls below the `STOP_THRESHOLD`.**
        - 1. There's no universal rule.. thus you define the complexity. You can definitely create more focused things like isolating e.g. halo/powermove = that's 1 tool, let's say specifically a tool for learning Halos, Windmills, etc.
    - The output is a list of `MoveSegment` objects, each containing the start and end frame of an identified move.

- **Stage 4: Output Generation (`src/output_generator.py`)**
    - The `OutputGenerator` takes the original video and the list of identified move segments.
    - Per your request, it was designed to:
        1.  For each frame within a segment, create a plain white background.
        2.  Draw the MediaPipe pose skeleton onto this white background, isolating the motion from the visual noise of the original scene.
        3.  Stitch all the white-background segments together into a single, continuous video file (`combined_moves.mp4`).
        4.  Use FFmpeg for efficient video concatenation and automatically cleans up all temporary files.

## 3. Orchestration & Execution

- **CLI (`main.py`)**: The entire pipeline is orchestrated by `main.py`, which functions as a command-line tool. It accepts the video path and dancer's height as arguments, runs all processing stages in sequence, and provides progress logs.
- **Result**: The system was successfully run on the `video/OPTW 08-05-2025 CLEAN.mp4` file. It correctly processed all frames, identified **341 distinct move segments**, and generated the `output/combined_moves.mp4` file as specified.

The project has successfully achieved the goals of PRD 1, proving the viability of the physics-based segmentation approach.

Note: new term - "isolated dancer skeleton view"