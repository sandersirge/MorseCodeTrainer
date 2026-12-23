"""Home menu with the daily practice card and the light/dark switch."""

from __future__ import annotations

import sys
from tkinter import TclError

import customtkinter as ctk

from ..controllers.practice_controller import PracticePresenter
from ..navigator import Navigator
from ..strings import t
from .practice_view import streak_text
from .theme import (
	get_appearance_mode,
	get_colors,
	set_appearance_mode,
	system_appearance_mode,
)
from .widgets import (
	MENU_BUTTON_WIDTH,
	HoverCaption,
	accent_color,
	add_focus_highlight,
	font_body,
	font_callout,
	font_mono,
	font_muted,
	make_button,
	make_frame,
	make_label,
	make_page,
	make_segmented,
	setup_keyboard_navigation,
)

# Colour emoji can crash Tk on Linux/X11 ("BadLength" in XRender), so Linux
# gets plain labels.
_USE_EMOJI = not sys.platform.startswith("linux")
_LABEL_LIGHT = t("home.theme_light_emoji") if _USE_EMOJI else t("home.theme_light")
_LABEL_DARK = t("home.theme_dark_emoji") if _USE_EMOJI else t("home.theme_dark")


def _clear(root) -> None:
	for widget in root.winfo_children():
		widget.destroy()


class HomeView:
	"""Landing screen: today's practice, then five main entries over the rest of the height."""

	def __init__(self, root, nav: Navigator, presenter: PracticePresenter | None = None) -> None:
		self.root = root
		self.nav = nav
		self.presenter = presenter
		# Start in the operating system's light/dark mode (darkdetect ships with
		# CustomTkinter); the toggle on this screen still switches it freely.
		initial_mode = system_appearance_mode()
		ctk.set_appearance_mode(initial_mode)
		ctk.set_default_color_theme("blue")
		set_appearance_mode(initial_mode)
		self._nav_buttons: list[ctk.CTkButton] = []

	def _on_theme_selected(self, selected: str) -> None:
		set_appearance_mode("dark" if selected == _LABEL_DARK else "light")
		# Rebuild so every colour (buttons, pattern, card) follows the new theme.
		self.root.after_idle(self.show)

	def show(self) -> None:
		_clear(self.root)
		self._nav_buttons = []
		page = make_page(
			self.root,
			title=t("home.morsekoodi_rakendus"),
			subtitle=t("home.programm_morsekoodi_oppimiseks_harjutamiseks"),
			relwidth=0.62,
			relheight=0.94,
		)

		theme_toggle = make_segmented(
			page.header,
			[_LABEL_LIGHT, _LABEL_DARK],
			command=self._on_theme_selected,
			font=font_muted(),
			height=34,
			corner_radius=10,
		)
		theme_toggle.set(_LABEL_DARK if get_appearance_mode() == "dark" else _LABEL_LIGHT)
		theme_toggle.place(relx=1.0, y=0, anchor="ne")

		menu = [
			(t("home.tutvustus"), t("home.caption_intro"), self.nav.introduction),
			(t("home.ope"), t("home.caption_learn"), self.nav.learn_hub),
			(t("home.harjutused"), t("home.caption_practice"), self.nav.practice_hub),
			(t("home.test"), t("home.caption_test"), self.nav.test),
			(t("home.sandbox"), t("home.caption_sandbox"), self.nav.translation_sandbox),
		]
		# Each entry gets an equal share of the height, so the menu fills the card.
		column = make_frame(page.body)
		column.grid(row=1, column=0, sticky="nsew", pady=(16, 0))
		column.grid_columnconfigure(0, weight=1)
		page.body.grid_rowconfigure(1, weight=1)
		if self.presenter is not None:
			self._practice_card(page.body).grid(row=0, column=0, sticky="ew", pady=(8, 0))
		for index, (label, caption, callback) in enumerate(menu):
			column.grid_rowconfigure(index, weight=1)
			item = make_frame(column)
			item.grid(row=index, column=0)
			button = make_button(
				item, label, command=callback, variant="primary", width=MENU_BUTTON_WIDTH
			)
			button.pack()
			HoverCaption(item, button, caption).frame.pack()
			add_focus_highlight(button)
			self._nav_buttons.append(button)

		exit_button = make_button(
			page.footer,
			t("home.valju_programmist"),
			command=self.nav.exit,
			variant="ghost",
			size="sm",
		)
		exit_button.grid(row=0, column=2, sticky="e")
		setup_keyboard_navigation([*self._nav_buttons, exit_button])
		try:
			self._nav_buttons[0].focus_set()
		except TclError:
			pass

	def _practice_card(self, parent) -> ctk.CTkFrame:
		"""Today's practice, the weakest characters and the way to the overview."""
		colors = get_colors()
		overview = self.presenter.overview()
		card = make_frame(
			parent,
			fg_color=colors.section_bg,
			corner_radius=18,
			border_width=2,
			border_color=colors.success_text if overview.done_today else colors.card_border,
		)
		card.grid_columnconfigure(0, weight=1)
		info = make_frame(card)
		info.grid(row=0, column=0, sticky="w", padx=(28, 12), pady=20)
		title = make_frame(info)
		title.grid(row=0, column=0, sticky="w")
		make_label(title, t("practice.title"), font=font_callout()).grid(row=0, column=0)
		if overview.streak:
			make_label(
				title,
				streak_text(overview.streak),
				font=font_body(),
				text_color=colors.success_text,
			).grid(row=0, column=1, padx=(16, 0))
		if overview.done_today:
			text = t("practice.card_done")
		elif overview.accuracy is None:
			text = t("practice.card_new")
		else:
			text = t("practice.card_todo")
		make_label(
			info,
			text,
			font=font_muted(),
			text_color=colors.text_muted,
			justify="left",
			wraplength=520,
		).grid(row=1, column=0, sticky="w", pady=(2, 0))
		if overview.weakest:
			make_label(
				info, "  ".join(overview.weakest), font=font_mono(24), text_color=accent_color()
			).grid(row=2, column=0, sticky="w", pady=(6, 0))

		actions = make_frame(card)
		actions.grid(row=0, column=1, padx=(0, 28), pady=20)
		start = make_button(
			actions,
			t("practice.again") if overview.done_today else t("practice.start"),
			command=self.nav.practice,
			variant="secondary" if overview.done_today else "positive",
		)
		details = make_button(
			actions, t("progress.title"), command=self.nav.progress, variant="secondary"
		)
		for row, button in enumerate((start, details)):
			button.grid(row=row, column=0, pady=(0 if row == 0 else 10, 0))
			add_focus_highlight(button)
			self._nav_buttons.append(button)
		return card


__all__ = ["HomeView"]
