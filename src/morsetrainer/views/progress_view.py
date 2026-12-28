"""Progress overview: three totals and a tile for every character."""

from __future__ import annotations

import customtkinter as ctk

from ..controllers.practice_controller import CharacterProgress, PracticePresenter, ProgressOverview
from ..navigator import Navigator
from ..strings import t
from .motion import blend
from .theme import get_colors
from .widgets import (
	accent_color,
	font_body,
	font_callout,
	font_mono,
	font_muted,
	footer_group,
	make_button,
	make_clickable,
	make_frame,
	make_label,
	make_page,
	pretty_morse,
)

_COLUMNS = 12


class ProgressView:
	"""Tiles are coloured by how well a character is known; clicking one plays it."""

	def __init__(self, *, root, nav: Navigator, audio_player, presenter: PracticePresenter) -> None:
		self.root = root
		self.nav = nav
		self.audio = audio_player
		self.presenter = presenter

	def show(self) -> None:
		for widget in self.root.winfo_children():
			widget.destroy()
		overview = self.presenter.overview()
		page = make_page(
			self.root,
			title=t("progress.title"),
			subtitle=t("progress.subtitle"),
			back=(t("common.tagasi_avalehele"), self.nav.home),
		)
		page.body.grid_rowconfigure(1, weight=1)
		self._totals(page.body, overview).grid(row=0, column=0, sticky="ew")
		self._tiles(page.body, overview.characters).grid(row=1, column=0, sticky="nsew", pady=16)
		self._legend(page.body).grid(row=2, column=0)
		self.detail = make_label(
			page.footer,
			t("progress.hint"),
			font=font_body(),
			text_color=get_colors().text_muted,
			wraplength=420,
			justify="left",
		)
		self.detail.grid(row=0, column=0, sticky="w")
		self._asking = False
		self.footer = page.footer
		self._show_actions()

	def _show_actions(self) -> None:
		buttons = self._new_buttons()
		if self.presenter.has_progress:
			make_button(
				buttons, t("progress.reset"), command=self._ask_reset, variant="ghost", size="sm"
			).grid(row=0, column=0, padx=(0, 16))
		make_button(buttons, t("practice.start"), command=self.nav.practice).grid(row=0, column=1)

	def _ask_reset(self) -> None:
		"""Replace the footer with the question, so nothing is deleted by one click."""
		self._asking = True
		self.detail.configure(text=t("progress.reset_question"), text_color=get_colors().error_text)
		buttons = self._new_buttons()
		cancel = make_button(
			buttons, t("progress.reset_cancel"), command=self.show, variant="secondary"
		)
		cancel.grid(row=0, column=0, padx=(0, 16))
		make_button(
			buttons, t("progress.reset_confirm"), command=self._reset, variant="danger"
		).grid(row=0, column=1)
		cancel.focus_set()

	def _reset(self) -> None:
		self.presenter.reset_progress()
		self.show()
		self.detail.configure(text=t("progress.reset_done"))

	def _new_buttons(self) -> ctk.CTkFrame:
		for old in self.footer.grid_slaves(row=0, column=2):
			old.destroy()
		return footer_group(self.footer, 2)

	def _totals(self, parent, overview: ProgressOverview) -> ctk.CTkFrame:
		accuracy = "–" if overview.accuracy is None else f"{round(overview.accuracy * 100)}%"
		totals = (
			(f"{overview.known}/{len(overview.characters)}", t("progress.known_total")),
			(accuracy, t("practice.right_answers")),
			(str(overview.streak), t("progress.streak")),
		)
		row = make_frame(parent)
		for column, (value, label) in enumerate(totals):
			row.grid_columnconfigure(column, weight=1, uniform="total")
			tile = make_frame(row, fg_color=get_colors().section_bg, corner_radius=16)
			tile.grid(row=0, column=column, sticky="ew", padx=(0 if column == 0 else 12, 0))
			make_label(tile, value, font=font_mono(28), text_color=accent_color()).pack(
				pady=(14, 0)
			)
			make_label(tile, label, font=font_body(), text_color=get_colors().text_muted).pack(
				pady=(0, 14)
			)
		return row

	@staticmethod
	def _status_color(status: str) -> str:
		"""Tile background; plain for characters that haven't been practised."""
		colors = get_colors()
		tint = {"known": colors.success_text, "learning": accent_color()}.get(status)
		return blend(colors.section_bg, tint, 0.3) if tint else colors.section_bg

	def _tiles(self, parent, characters: list[CharacterProgress]) -> ctk.CTkFrame:
		colors = get_colors()
		grid = make_frame(parent)
		for index, item in enumerate(characters):
			row, column = divmod(index, _COLUMNS)
			grid.grid_rowconfigure(row, weight=1, uniform="tile")
			grid.grid_columnconfigure(column, weight=1, uniform="tile")
			tile = make_frame(
				grid,
				fg_color=self._status_color(item.status),
				corner_radius=10,
				border_width=2,
				border_color=colors.card_border,
			)
			tile.grid(row=row, column=column, sticky="nsew", padx=3, pady=3)
			content = make_frame(tile)
			content.place(relx=0.5, rely=0.5, anchor="center")
			char = make_label(content, item.char, font=font_callout())
			char.pack()
			morse = make_label(
				content, pretty_morse(item.morse), font=font_muted(), text_color=colors.text_muted
			)
			morse.pack()
			make_clickable(
				tile, lambda m=item.morse: self.audio.play_morse(m), content, char, morse
			)
			for widget in (tile, content, char, morse):
				widget.bind("<Enter>", lambda _e, i=item: self._describe(i), add="+")
			tile.bind("<FocusIn>", lambda _e, i=item: self._describe(i), add="+")
		return grid

	def _describe(self, item: CharacterProgress) -> None:
		if self._asking:
			return  # keep the question visible
		if item.status == "new":
			text = t("progress.not_practised", char=item.char)
		else:
			text = t("progress.detail", char=item.char, correct=item.correct, wrong=item.wrong)
		self.detail.configure(text=text)

	def _legend(self, parent) -> ctk.CTkFrame:
		row = make_frame(parent)
		names = {
			"known": t("progress.known"),
			"learning": t("progress.learning"),
			"new": t("progress.new"),
		}
		for column, (status, name) in enumerate(names.items()):
			make_frame(
				row,
				width=18,
				height=18,
				corner_radius=5,
				fg_color=self._status_color(status),
				border_width=1,
				border_color=get_colors().text_placeholder,
			).grid(row=0, column=2 * column, padx=(24, 8))
			make_label(row, name, font=font_muted()).grid(row=0, column=2 * column + 1)
		return row


__all__ = ["ProgressView"]
