import logging
from logging.handlers import RotatingFileHandler
import os

def setup_logging(log_level: str = "INFO", log_file: str = "app.log"):
    """Set up logging configuration"""
    log_formatter = logging.Formatter(
        "[%(asctime)s] [%(levelname)s] [%(name)s]: %(message)s",
        datefmt="%Y-%m-%d %H:%M:%S"
    )

    root_logger = logging.getLogger()
    root_logger.setLevel(log_level.upper())

    # Remove existing handlers
    while root_logger.handlers:
        root_logger.handlers.pop()

    # Console Handler
    console_handler = logging.StreamHandler()
    console_handler.setFormatter(log_formatter)
    root_logger.addHandler(console_handler)

    # File Handler (optional, rotating)
    if log_file:
        os.makedirs("logs", exist_ok=True)
        file_handler = RotatingFileHandler(
            f"logs/{log_file}", maxBytes=5 * 1024 * 1024, backupCount=5
        )
        file_handler.setFormatter(log_formatter)
        root_logger.addHandler(file_handler)

    # Silence noisy loggers if needed
    logging.getLogger("uvicorn.access").setLevel(logging.WARNING)

    logging.info("Logging is configured.")
