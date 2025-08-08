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

    if not move_segments:
        logger.warning("No move segments were found. Check your thresholds or the video content.")
        return

    # 4. OutputGenerator
    output_generator = OutputGenerator(
        video_path=args.video_path,
        segments=move_segments,
        frame_data=frame_data
    )
    output_generator.generate_combined_video()
    output_generator.generate_pose_json()

    logger.info("======================================================")
    logger.info("              MVP Processing Complete                 ")
    logger.info(f"Generated a combined video of all {len(move_segments)} moves in the 'output' directory.")
    logger.info("======================================================")


if __name__ == "__main__":
    main()
