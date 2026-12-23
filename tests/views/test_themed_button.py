"""Hover, press and disabled looks of the shared button, on a real (hidden) window."""

import tkinter

import customtkinter as ctk
import pytest

from morsetrainer.views.theme import get_colors
from morsetrainer.views.widgets import get_button_style, make_button


@pytest.fixture
def root():
	try:
		window = ctk.CTk()
	except tkinter.TclError:
		pytest.skip("needs a display")
	window.configure(fg_color=get_colors().card_bg)
	window.withdraw()
	yield window
	window.destroy()


def _button(root, variant="primary"):
	return make_button(root, "OK", command=lambda: None, variant=variant)


@pytest.mark.parametrize("variant", ["primary", "positive", "secondary", "danger", "ghost"])
def test_hover_and_back(root, variant):
	button, style = _button(root, variant), get_button_style(variant)
	button._hover_start()
	assert button.cget("fg_color") == style.hover_color
	button._hover_end()
	assert button.cget("fg_color") == style.fg_color


def test_disabled_button_looks_disabled(root):
	button, style = _button(root), get_button_style("primary")
	button.configure(state="disabled")
	assert button.cget("fg_color") not in (style.fg_color, style.hover_color)
	button._hover_start()
	assert button.cget("fg_color") != style.hover_color
	button._hover_end()
	button.configure(state="normal")
	assert button.cget("fg_color") == style.fg_color


def test_disabling_a_hovered_button_does_not_leave_the_hover_colour(root):
	button, style = _button(root), get_button_style("primary")
	button._hover_start()
	button.configure(state="disabled")
	button._hover_end()
	button.configure(state="normal")
	assert button.cget("fg_color") == style.fg_color
