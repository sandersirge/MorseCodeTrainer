"""Daily practice, the progress overview and the home card, on a real (hidden) window."""

import random
from datetime import date
from tkinter import TclError
from unittest.mock import MagicMock

import pytest

from morsetrainer.controllers.practice_controller import PracticePresenter
from morsetrainer.services.progress_store import ProgressStore
from morsetrainer.strings import t
from morsetrainer.views.home_view import HomeView
from morsetrainer.views.practice_view import PracticeView
from morsetrainer.views.progress_view import ProgressView

TODAY = date(2026, 12, 23)


@pytest.fixture
def store(tmp_path):
	return ProgressStore(tmp_path / "p.json")


@pytest.fixture
def clock():
	return MagicMock(return_value=0.0)


@pytest.fixture
def presenter(store, clock):
	return PracticePresenter(store, random.Random(1), clock=clock, today=lambda: TODAY)


@pytest.fixture
def view(root, presenter):
	view = PracticeView(root=root, nav=MagicMock(), audio_player=MagicMock(), presenter=presenter)
	view.show()
	yield view
	view._clear()


def _texts(widget):
	"""Every text on the screen."""
	found = []
	for child in widget.winfo_children():
		try:
			found.append(child.cget("text"))
		except (ValueError, TclError):
			pass
		found += _texts(child)
	return found


def _right_answer(view):
	question = view.presenter.current_state().question
	return question.morse if question.kind == "write" else question.char


def test_enter_checks_and_then_continues(view):
	view._continue()  # nothing typed yet
	assert view.presenter.current_state().result is None
	view.entry.insert(0, _right_answer(view))
	view._continue()
	assert view.feedback.cget("text") == t("keyer.correct")
	assert view.main_button.cget("text") == t("common.liigu_edasi")
	assert view.skip_button.cget("state") == "disabled"
	view._continue()
	assert view.presenter.current_state().result is None
	assert view.entry.get() == ""


def test_dont_know_shows_the_answer(view):
	char = view.presenter.current_state().question.char
	view._answer("")
	assert char in view.feedback.cget("text")


def test_listening_questions_play_themselves(view):
	for _ in range(30):
		question = view.presenter.current_state().question
		view.audio.play_morse.reset_mock()
		view._render(view.presenter.current_state())
		assert view.audio.play_morse.called == (question.kind == "listen")
		view._answer("")
		view._continue()


def test_summary_after_the_time_is_used(root, view, clock):
	view._answer("")
	while view.presenter.current_state().question:
		clock.return_value += 30
		view._continue() if view.presenter.current_state().result is not None else view._answer("")
	texts = _texts(root)
	assert t("practice.done_title") in texts
	assert t("practice.streak_one") in texts
	assert view._timer is None


def test_stopping_early(root, view):
	view._answer(_right_answer(view))
	view._show_summary()
	assert {t("practice.stopped_title"), t("practice.no_misses"), "1/1"} <= set(_texts(root))


def test_stopping_before_any_answer_goes_home(view):
	view._show_summary()
	view.nav.home.assert_called_once()
	assert view._timer is None


def test_progress_view(root, presenter, store):
	store.record_many({"K": (9, 0), "M": (1, 3)})
	view = ProgressView(root=root, nav=MagicMock(), audio_player=MagicMock(), presenter=presenter)
	view.show()
	assert "77%" in _texts(root)  # 10 of 13
	view._describe(presenter.overview().characters[0])
	assert view.detail.cget("text") == t("progress.not_practised", char="A")


def test_reset_asks_first(root, presenter, store):
	view = ProgressView(root=root, nav=MagicMock(), audio_player=MagicMock(), presenter=presenter)
	view.show()
	assert t("progress.reset") not in _texts(root)  # nothing to delete yet
	store.record_many({"K": (9, 0)})
	view.show()
	assert t("progress.reset") in _texts(root)
	view._ask_reset()
	view._describe(presenter.overview().characters[0])  # hovering must not hide the question
	assert view.detail.cget("text") == t("progress.reset_question")
	assert store.has_progress
	view._reset()
	assert not store.has_progress
	assert t("progress.reset") not in _texts(root)
	assert view.detail.cget("text") == t("progress.reset_done")


def test_home_card(root, presenter, store):
	home = HomeView(root, MagicMock(), presenter)
	home.show()
	assert t("practice.card_new") in _texts(root)
	store.record_many({"M": (1, 3)})
	home.show()
	assert {t("practice.card_todo"), "M"} <= set(_texts(root))
	store.add_practice_day(TODAY)
	home.show()
	assert {t("practice.card_done"), t("practice.again")} <= set(_texts(root))
