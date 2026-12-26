"""Daily practice: one short question at a time until five minutes are used up."""

from __future__ import annotations

import math

import customtkinter as ctk

from ..controllers.practice_controller import PracticePresenter, PracticeState
from ..model.practice import MORSE_BY_CHAR, SESSION_SECONDS
from ..navigator import Navigator
from ..strings import t
from .motion import tween_color
from .theme import get_colors
from .widgets import (
	accent_color,
	font_body,
	font_callout,
	font_mono,
	footer_group,
	make_button,
	make_entry,
	make_frame,
	make_label,
	make_page,
	make_progress_bar,
	pretty_morse,
	spread_rows,
)

_TIMER_MS = 250


def streak_text(days: int) -> str:
	return t("practice.streak_one") if days == 1 else t("practice.streak", days=days)


class PracticeView:
	"""Asks the questions, then shows a summary."""

	def __init__(self, *, root, nav: Navigator, audio_player, presenter: PracticePresenter) -> None:
		self.root = root
		self.nav = nav
		self.audio = audio_player
		self.presenter = presenter
		self._timer: str | None = None

	def show(self) -> None:
		"""Start a new session."""
		self._clear()
		state = self.presenter.start(with_sound=self.audio.available)
		self._build()
		self._render(state)
		self._tick()

	def _clear(self) -> None:
		self.audio.stop()
		if self._timer is not None:
			self.root.after_cancel(self._timer)
			self._timer = None
		for widget in self.root.winfo_children():
			widget.destroy()

	# Questions ------------------------------------------------------------------

	def _build(self) -> None:
		colors = get_colors()
		page = make_page(
			self.root, title=t("practice.title"), back=(t("common.tagasi"), self._leave)
		)
		time_row = make_frame(page.header)
		time_row.grid(row=2, column=0, sticky="ew", pady=(10, 0), padx=60)
		time_row.grid_columnconfigure(0, weight=1)
		self.time_bar = make_progress_bar(
			time_row, root=self.root, height=10, progress_color=colors.success_text
		)
		self.time_bar.grid(row=0, column=0, sticky="ew")
		self.time_label = make_label(time_row, "", font=font_body(), text_color=colors.text_muted)
		self.time_label.grid(row=1, column=0, pady=(6, 0))

		page.body.grid_rowconfigure(0, weight=1)
		panel = make_frame(page.body, fg_color=colors.section_bg, corner_radius=20)
		panel.grid(row=0, column=0, sticky="nsew", pady=(8, 20))
		panel.grid_columnconfigure(0, weight=1)
		spread_rows(panel, 3)
		self.task = make_label(panel, "", font=font_callout(), text_color=colors.text_muted)
		self.task.grid(row=1, column=0)
		self.prompt = make_label(panel, "", font=font_mono(72))
		self.prompt.grid(row=2, column=0, pady=20)
		self.listen_button = make_button(
			panel, t("koch.play_again"), command=self._play, variant="secondary"
		)
		self.listen_button.grid(row=3, column=0)

		self.entry = make_entry(
			page.body,
			font=font_mono(30),
			width=420,
			justify="center",
			placeholder_text=t("practice.entry"),
		)
		self.entry.grid(row=1, column=0)
		# The screen is built before it is shown, and a hidden field can't take the focus.
		self.entry.bind("<Map>", lambda _e: self.entry.focus_set(), add="+")
		for key in ("<Return>", "<KP_Enter>"):
			self.entry.bind(key, lambda _e: self._continue())
		self.feedback = make_label(page.body, "", font=font_callout())
		self.feedback.grid(row=2, column=0, pady=(12, 10))

		left, center, right = (footer_group(page.footer, column) for column in range(3))
		make_button(
			left, t("common.lopeta_treening"), command=self._show_summary, variant="danger"
		).grid(row=0, column=0)
		self.main_button = make_button(center, t("keyer.check"), command=self._continue)
		self.main_button.grid(row=0, column=0)
		self.skip_button = make_button(
			right, t("practice.dont_know"), command=lambda: self._answer(""), variant="secondary"
		)
		self.skip_button.grid(row=0, column=0)

	def _render(self, state: PracticeState) -> None:
		question = state.question
		if question is None:
			self._show_summary()
			return
		answered = state.result is not None
		self.main_button.configure(text=t("common.liigu_edasi") if answered else t("keyer.check"))
		self.skip_button.configure(state="disabled" if answered else "normal")
		if answered:
			self._show_result(state)
			return
		task, prompt = {
			"read": (t("practice.read"), pretty_morse(question.morse)),
			"listen": (t("practice.listen"), "♪"),
			"write": (t("practice.write"), question.char),
		}[question.kind]
		self.task.configure(text=task)
		self.prompt.configure(text=prompt)
		self.feedback.configure(text="")
		self.entry.delete(0, "end")
		self.entry.focus_set()
		if question.kind == "listen":
			self.listen_button.grid()
			self._play()
		else:
			self.listen_button.grid_remove()

	def _show_result(self, state: PracticeState) -> None:
		colors = get_colors()
		question = state.question
		if state.result:
			text, color = t("keyer.correct"), colors.success_text
		else:
			morse = pretty_morse(question.morse)
			text = t("practice.wrong", char=question.char, morse=morse)
			color = colors.error_text
		self.feedback.configure(text=text)
		tween_color(self.feedback, "text_color", colors.card_bg, color, 200)

	def _tick(self) -> None:
		remaining = self.presenter.remaining()
		self.time_bar.set(1 - remaining / SESSION_SECONDS)
		minutes, seconds = divmod(math.ceil(remaining), 60)
		self.time_label.configure(text=t("practice.time_left", time=f"{minutes}:{seconds:02d}"))
		self._timer = self.root.after(_TIMER_MS, self._tick)

	# Actions --------------------------------------------------------------------

	def _play(self) -> None:
		question = self.presenter.current_state().question
		if question is not None:
			self.audio.play_morse(question.morse)

	def _continue(self) -> None:
		"""Check the answer, or go on when it has been checked."""
		if self.presenter.current_state().result is not None:
			self.audio.stop()
			self._render(self.presenter.next())
		elif self.entry.get().strip():
			self._answer(self.entry.get())

	def _answer(self, given: str) -> None:
		self._render(self.presenter.answer(given))
		self.entry.focus_set()

	def _leave(self) -> None:
		self._clear()
		self.nav.home()

	# Summary --------------------------------------------------------------------

	def _show_summary(self) -> None:
		state = self.presenter.current_state()
		if state.answered == 0:
			self._leave()
			return
		self._clear()
		colors = get_colors()
		page = make_page(
			self.root,
			title=t("practice.done_title") if state.completed else t("practice.stopped_title"),
			subtitle=streak_text(self.presenter.overview().streak) if state.completed else None,
			relwidth=0.6,
			relheight=0.62,
		)
		spread_rows(page.body, 3)
		make_label(
			page.body,
			f"{state.correct}/{state.answered}",
			font=font_mono(56),
			text_color=accent_color(),
		).grid(row=1, column=0)
		make_label(
			page.body, t("practice.right_answers"), font=font_body(), text_color=colors.text_muted
		).grid(row=2, column=0, pady=(0, 24))
		self._missed_tiles(page.body, state.missed).grid(row=3, column=0)

		left, right = footer_group(page.footer, 0), footer_group(page.footer, 2)
		make_button(
			left, t("common.tagasi_avalehele"), command=self.nav.home, variant="secondary"
		).grid(row=0, column=0)
		again = make_button(right, t("practice.again"), command=self.show)
		again.grid(row=0, column=0)
		again.focus_set()

	def _missed_tiles(self, parent, missed: list[str]) -> ctk.CTkFrame:
		"""The characters answered wrong, as a reminder of how they sound."""
		colors = get_colors()
		frame = make_frame(parent)
		title = t("practice.missed") if missed else t("practice.no_misses")
		make_label(frame, title, font=font_callout()).pack(pady=(0, 12))
		row = make_frame(frame)
		row.pack()
		for column, char in enumerate(missed):
			tile = make_frame(row, fg_color=colors.section_bg, corner_radius=14)
			tile.grid(row=0, column=column, padx=5)
			make_label(tile, char, font=font_mono(24)).pack(padx=14, pady=(8, 0))
			make_label(
				tile, pretty_morse(MORSE_BY_CHAR[char]), font=font_body(), text_color=accent_color()
			).pack(padx=14, pady=(0, 8))
		return frame


__all__ = ["PracticeView", "streak_text"]
