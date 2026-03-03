# Project Narrative & Proof

Generated: 2026-03-03

## User Journey
1. Discover the project value in the repository overview and launch instructions.
2. Run or open the build artifact for breaking-flashcards and interact with the primary experience.
3. Observe output/behavior through the documented flow and visual/code evidence below.
4. Reuse or extend the project by following the repository structure and stack notes.

## Design Methodology
- Iterative implementation with working increments preserved in Git history.
- Show-don't-tell documentation style: direct assets and source excerpts instead of abstract claims.
- Traceability from concept to implementation through concrete files and modules.

## Progress
- Latest commit: 56d80dc (2026-03-02) - docs: add professional README with badges
- Total commits: 2
- Current status: repository has baseline narrative + proof documentation and CI doc validation.

## Tech Stack
- Detected stack: Python, GitHub Actions

## Main Key Concepts
- Key module area: `src`

## What I'm Bringing to the Table
- End-to-end ownership: from concept framing to implementation and quality gates.
- Engineering rigor: repeatable workflows, versioned progress, and implementation-first evidence.
- Product clarity: user-centered framing with explicit journey and value articulation.

## Show Don't Tell: Screenshots
![Code excerpt screenshot](assets/code-excerpt-screenshot.txt.png)

## Show Don't Tell: Code Excerpt
Source: `main.py`

```py
# main.py
import argparse
from src.utils.logging_config import setup_logging, get_logger
from src.video_processor import VideoProcessor
from src.physics_engine import PhysicsEngine
from src.segmentation_engine import SegmentationEngine
from src.output_generator import OutputGenerator
# Set up logging as the first step
setup_logging()
logger = get_logger(__name__)
def main():
    """
    Main function to orchestrate the video processing pipeline.
    """
    logger.info("======================================================")
    logger.info("      Physics-Informed Flashcard Tool - MVP Start     ")
    logger.info("======================================================")
    parser = argparse.ArgumentParser(description="Process a breaking video to extract moves.")
    parser.add_argument("video_path", type=str, help="Path to the video file.")
    parser.add_argument("dancer_height", type=float, help="Height of the dancer in meters.")
    args = parser.parse_args()
    logger.info(f"Starting video processing for: {args.video_path}")
    # 1. VideoProcessor
    video_processor = VideoProcessor(video_path=args.video_path, dancer_height_m=args.dancer_height)
    frame_data = video_processor.process_video()
    if not frame_data:
        logger.error("Video processing failed. No frame data extracted.")
        return
    logger.info(f"Successfully processed video. Extracted data for {len(frame_data)} frames.")
    # 2. PhysicsEngine
    physics_engine = PhysicsEngine(frame_data_list=frame_data)
    frame_data = physics_engine.run_calculations()
    # 3. SegmentationEngine
    segmentation_engine = SegmentationEngine(frame_data_list=frame_data)
    move_segments = segmentation_engine.find_move_segments()
```
