"""Behaviour of the timed test's question screen, without a real window."""

from unittest.mock import MagicMock

import pytest

from morsetrainer.controllers.test_controller import TestPresenter
from morsetrainer.model.test_session import TestSession
from morsetrainer.views import test_runner_screen


@pytest.fixture
def clock(monkeypatch):
	"""A clock the test moves by hand."""
	now = MagicMock(return_value=100.0)
	monkeypatch.setattr(test_runner_screen.time, "time", now)
	return now


def _screen(monkeypatch, presenter):
	for name in ("make_font", "font_mono"):
		monkeypatch.setattr(test_runner_screen, name, MagicMock())
	screen = test_runner_screen.TestRunnerScreen(
		MagicMock(),
		MagicMock(),
		presenter,
		MagicMock(),
		on_review=MagicMock(),
		on_exit_to_menu=MagicMock(),
	)
	screen._ensure_layout = lambda: True
	screen.show_results = MagicMock()
	screen.answer_entry = MagicMock()
	screen.answer_entry.get.return_value = "x"
	return screen


def test_time_adds_up_over_visits_and_enter_counts_it_once(monkeypatch, clock):
	presenter = TestPresenter(TestSession(["a", "b"], [".-", "-..."]))
	screen = _screen(monkeypatch, presenter)
	clock.return_value = 120.0
	screen._handle_submit(None)  # 20 s on the first question
	clock.return_value = 125.0
	screen._previous_question()  # 5 s on the second
	clock.return_value = 126.0
	screen._next_question()  # 1 s more on the first
	clock.return_value = 128.0
	screen._handle_submit(None)  # 2 s more on the second, then results
	summary = screen.show_results.call_args.args[0]
	assert [response.elapsed for response in summary.responses] == [21.0, 7.0]


def test_empty_test_returns_to_the_menu(monkeypatch, clock):
	screen = _screen(monkeypatch, TestPresenter(TestSession([], [])))
	screen.begin()
	screen.on_exit_to_menu.assert_called_once()
