"""The interactive introduction page and the menu captions."""

from unittest.mock import MagicMock

import pytest

from morsetrainer.strings import t
from morsetrainer.views import introduction_view
from morsetrainer.views.introduction_view import DEMO_WPM, MAX_LENGTH, IntroductionView
from morsetrainer.views.widgets import HoverCaption, make_button


@pytest.fixture
def view(root):
	view = IntroductionView(root, MagicMock(), MagicMock())
	view.show()
	yield view
	for widget in root.winfo_children():
		widget.destroy()


@pytest.fixture
def frozen_animation(monkeypatch):
	"""Keep playback running: animations never advance or finish."""
	monkeypatch.setattr(introduction_view, "animate", MagicMock())


def _type(view, text):
	view.entry.delete(0, "end")
	view.entry.insert(0, text)
	view._on_typed()


def test_typing_redraws_the_word(view):
	_type(view, "a")
	assert view._morse == ".-"


def test_unsupported_character_is_explained_and_keeps_the_drawing(view):
	_type(view, "a")
	_type(view, "a€")
	assert "€" in view.message.cget("text")
	assert view._morse == ".-"
	_type(view, "a")
	assert view.message.cget("text") == t("intro.hint")


def test_empty_word_cannot_be_played(view):
	_type(view, "")
	assert view.play_button.cget("state") == "disabled"
	view._play()
	view.audio.play_morse.assert_not_called()


def test_long_text_is_cut(view):
	_type(view, "e" * 30)
	assert len(view.entry.get()) == MAX_LENGTH


def test_play_and_stop(view, frozen_animation):
	_type(view, "k")
	view._toggle()
	view.audio.play_morse.assert_called_once_with("-.-", wpm=DEMO_WPM)
	assert view.play_button.cget("text") == t("intro.stop")
	view._toggle()
	view.audio.stop.assert_called_once()
	assert view.play_button.cget("text") == t("intro.listen")


def test_leaving_stops_the_sound(view, frozen_animation):
	view._play()
	view._leave(view.nav.koch)
	view.audio.stop.assert_called_once()
	view.nav.koch.assert_called_once()


def test_pointing_at_a_rule_lights_only_it(view):
	view._point_at("dash")
	view._point_at("word_gap")
	assert view._lit == "word_gap"
	borders = {kind: card.cget("border_color") for kind, card in view._rules.items()}
	assert [kind for kind, color in borders.items() if color == borders["word_gap"]] == ["word_gap"]


def test_menu_caption_is_hidden_until_shown(root):
	caption = HoverCaption(root, make_button(root, "OK", command=lambda: None), "Text")
	assert not caption._label.place_info()
	caption._fade_to(1.0)
	assert caption._label.place_info()
	caption._fade_to(0.0)
	assert not caption._label.place_info()
