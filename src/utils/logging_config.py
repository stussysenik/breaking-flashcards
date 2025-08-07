# src/utils/logging_config.py
import logging
import sys

def setup_logging():
    """
    Configures the root logger for the application.
    """
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s - %(levelname)s - %(name)s - %(message)s",
        stream=sys.stdout,
    )
    # Silence some of the overly verbose loggers from libraries
    logging.getLogger("mediapipe").setLevel(logging.WARNING)
    logging.getLogger("pyspark").setLevel(logging.WARNING)

def get_logger(name: str) -> logging.Logger:
    """
    Returns a logger with the specified name.
    """
    return logging.getLogger(name)
