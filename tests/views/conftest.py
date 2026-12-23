"""Shared window for the tests that need real widgets.

One for the whole run: Tk does not reliably start a second time in the same process.
"""

import tkinter

import customtkinter as ctk
import pytest

from morsetrainer.views.theme import get_colors


@pytest.fixture(scope="session")
def root():
	try:
		window = ctk.CTk()
	except tkinter.TclError:
		pytest.skip("needs a display")
	window.configure(fg_color=get_colors().card_bg)
	window.withdraw()
	yield window
	window.destroy()
