"""The log file, which is the only trace of an error in the packaged app."""

import logging
import sys

import pytest

from morsetrainer.services.app_log import log_error, start_logging


@pytest.fixture(autouse=True)
def clean_root_logger():
	"""Close and remove the handlers the test added."""
	logger = logging.getLogger()
	before, level = list(logger.handlers), logger.level
	yield
	for handler in set(logger.handlers) - set(before):
		logger.removeHandler(handler)
		handler.close()
	logger.setLevel(level)


def _log_an_error():
	try:
		raise ValueError("katki")
	except ValueError as error:
		log_error(type(error), error, error.__traceback__)


def test_unhandled_error_is_written_with_its_traceback(tmp_path):
	path = tmp_path / "new folder" / "app.log"
	start_logging(path)
	_log_an_error()
	text = path.read_text(encoding="utf-8")
	assert "ValueError: katki" in text
	assert "_log_an_error" in text


def test_works_without_a_console(tmp_path, monkeypatch):
	monkeypatch.setattr(sys, "stderr", None)
	start_logging(tmp_path / "app.log")
	_log_an_error()
	assert "katki" in (tmp_path / "app.log").read_text(encoding="utf-8")


def test_unwritable_folder_does_not_stop_the_app(tmp_path):
	(tmp_path / "file").write_text("")
	start_logging(tmp_path / "file" / "app.log")
	_log_an_error()
