"""Log file of the desktop app, kept next to the saved progress as ``app.log``.

The packaged app has no console, so without the file an error would leave no trace.
"""

from __future__ import annotations

import logging
import sys
from logging.handlers import RotatingFileHandler
from pathlib import Path

from .progress_store import default_data_dir

_log = logging.getLogger(__name__)
_MAX_BYTES = 256 * 1024
_FORMAT = "%(asctime)s %(levelname)s %(name)s: %(message)s"


def start_logging(path: Path | None = None) -> None:
	"""Write warnings and errors to the log file, and to the console if there is one."""
	path = path or default_data_dir() / "app.log"
	handlers: list[logging.Handler] = []
	if sys.stderr is not None:  # None in the packaged Windows app
		handlers.append(logging.StreamHandler())
	try:
		path.parent.mkdir(parents=True, exist_ok=True)
		handlers.append(
			RotatingFileHandler(path, maxBytes=_MAX_BYTES, backupCount=1, encoding="utf-8")
		)
	except OSError:
		pass  # a read-only disk must not stop the app from starting
	root_logger = logging.getLogger()
	root_logger.setLevel(logging.WARNING)
	for handler in handlers:
		handler.setFormatter(logging.Formatter(_FORMAT))
		root_logger.addHandler(handler)


def log_error(exc_type, exc, traceback) -> None:
	"""Log an unhandled error; fits both ``sys.excepthook`` and Tk's callback hook."""
	if issubclass(exc_type, KeyboardInterrupt):
		return
	_log.error("Unhandled error", exc_info=(exc_type, exc, traceback))


__all__ = ["log_error", "start_logging"]
