"""Audio settings are saved once per slider drag, not on every step."""

from unittest.mock import MagicMock

import pytest

from morsetrainer.application import SAVE_DELAY_MS, DelayedSave


class FakeRoot:
	"""Stands in for Tk's timers."""

	def __init__(self):
		self.jobs = {}
		self.count = 0

	def after(self, delay, callback):
		assert delay == SAVE_DELAY_MS
		self.count += 1
		self.jobs[f"job{self.count}"] = callback
		return f"job{self.count}"

	def after_cancel(self, job):
		self.jobs.pop(job, None)

	def run(self):
		for callback in list(self.jobs.values()):
			callback()


@pytest.fixture
def root():
	return FakeRoot()


def test_only_the_last_value_is_saved(root):
	save = MagicMock()
	delayed = DelayedSave(root, save)
	for value in (10, 11, 12):
		delayed(value)
	save.assert_not_called()
	root.run()
	save.assert_called_once_with(12)
	assert root.jobs == {}


def test_flush_saves_at_once_and_only_once(root):
	save = MagicMock()
	delayed = DelayedSave(root, save)
	delayed.flush()
	save.assert_not_called()
	delayed(10)
	delayed.flush()
	delayed.flush()
	root.run()
	save.assert_called_once_with(10)
