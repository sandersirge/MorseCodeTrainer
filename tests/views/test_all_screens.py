"""Opens every screen of the real app on a hidden window and runs through each exercise."""

from unittest.mock import MagicMock

import pytest

from morsetrainer import application
from morsetrainer.services.progress_store import ProgressStore
from morsetrainer.strings import t
from morsetrainer.views import theme


@pytest.fixture(scope="module", params=["dark", "light"])
def app(request, root, tmp_path_factory):
	"""Built once per theme, with its own empty progress file."""
	store = ProgressStore(tmp_path_factory.mktemp("data") / "progress.json")
	errors = []
	with pytest.MonkeyPatch.context() as patch:
		patch.setattr(application, "ProgressStore", lambda: store)
		# Tk only reports errors in callbacks; collect them so they fail the tests.
		patch.setattr(root, "report_callback_exception", lambda *error: errors.append(error))
		steps = application.build_steps(root=root, pygame_module=MagicMock(), window=MagicMock())
		while True:
			try:
				next(steps)
			except StopIteration as finished:
				app = finished.value
				break
		previous = theme.get_appearance_mode()
		theme.set_appearance_mode(request.param)
		app.store = store
		yield app
		app.show_home(animated=False)
		root.update_idletasks()
		theme.set_appearance_mode(previous)
		for widget in root.winfo_children():
			widget.destroy()
	assert errors == []


def test_menus(app):
	for show in (
		app.show_home,
		app.show_introduction,
		app.show_learn_hub,
		app.show_practice_hub,
		app.show_progress,
	):
		show()
		app.root.update_idletasks()


def test_closed_screens_leave_no_timers(app):
	"""A leftover timer can call a new widget's handler that got the same internal name."""
	tk = app.root.tk
	before = tk.splitlist(tk.call("after", "info"))  # other tests' leftovers
	for show in (app.show_translation_sandbox, app.show_introduction, app.show_home):
		for _ in range(2):  # the second time destroys the first one's widgets
			show()
			app.root.update_idletasks()
	commands = [
		tk.splitlist(tk.splitlist(tk.call("after", "info", timer))[0])[0]
		for timer in tk.splitlist(tk.call("after", "info"))
		if timer not in before
	]
	assert [name for name in commands if not tk.call("info", "commands", name)] == []


def test_flashcards(app):
	app.show_flashcards()
	view = app.flashcard_view
	for show_deck in (view.show_letters, view.show_numbers, view.show_symbols):
		show_deck()
		view.toggle_card()
	app.root.update_idletasks()


def test_koch_lesson(app):
	app.show_koch()
	view = app.koch_view
	view._new_exercise()
	view.entry.insert(0, view.presenter.exercise_text)
	view._check()
	assert app.store.koch_level == 3
	assert view._labels["result"].cget("text") == t(
		"koch.passed_level_up", percent=100, char=view.presenter.current_state().new_char
	)


def test_translation_drills(app):
	app.show_translation()
	view = app.translation_view
	for show_drill in (view.show_morse_to_text, view.show_text_to_morse):
		show_drill()
		app.root.update_idletasks()


def test_keyer(app):
	app.show_keyer()
	view = app.keyer_view
	view._on_press()
	view._on_release()
	view._check()
	app.root.update_idletasks()


def test_timed_test_from_start_to_review(app):
	app.show_test()
	app.test_view.menu_screen._show_confirmation()
	runner = app.test_view.runner_screen
	runner.begin()
	for _ in range(app.test_presenter.total_questions()):
		runner._handle_submit(None)
	assert runner.summary is not None
	runner.on_review(runner.summary)
	app.root.update_idletasks()


def test_sandbox_translates(app):
	app.show_translation_sandbox()
	view = app.translation_sandbox_view
	view.translation_section._set_input_text("sos")
	view._on_translate()
	assert "... --- ..." in view.translation_section.output_text.get("1.0", "end")


def test_daily_practice(app):
	app.show_practice()
	app.practice_view._answer("")
	app.practice_view._show_summary()
	app.root.update_idletasks()


def test_audio_settings_are_saved_when_the_app_closes(app, monkeypatch):
	store = app.translation_sandbox_presenter._store
	store.update(store.settings.with_wpm(33))
	assert app.store.audio_settings() is None  # still waiting for the slider to rest
	monkeypatch.setattr(app.root, "destroy", lambda: None)
	app.quit()
	assert app.store.audio_settings().wpm == 33
