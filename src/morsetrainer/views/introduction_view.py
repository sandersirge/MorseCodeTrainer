"""Introduction: type a word, see its Morse rhythm drawn to scale, and hear it."""

from __future__ import annotations

from collections.abc import Callable

import customtkinter as ctk

from ..exceptions import MorseTrainerError
from ..model.timeline import UNITS, Segment, build_timeline
from ..navigator import Navigator
from ..strings import t
from ..utils.morse_translator import convert_text_to_morse
from .motion import Animation, animate, blend
from .theme import get_colors, resolve_font_family
from .widgets import (
	accent_color,
	font_body,
	font_callout,
	font_mono,
	font_muted,
	make_button,
	make_clickable,
	make_entry,
	make_frame,
	make_label,
	make_page,
)

EXAMPLE = "TERE EMA"  # has every kind of segment, also a gap between words
MAX_LENGTH = 10  # longer texts get too small to read on the timeline
DEMO_WPM = 8  # slow enough to follow by eye
_UNIT_MS = 1200 / DEMO_WPM


class TimelineCanvas(ctk.CTkCanvas):
	"""Draws the segments to scale, and can highlight one kind or a playing position."""

	def __init__(self, parent) -> None:
		self._background = get_colors().section_bg
		super().__init__(parent, height=90, highlightthickness=0, bd=0, bg=self._background)
		self._segments: list[Segment] = []
		self._letters = ""
		self._highlighted: str | None = None
		self._position: float | None = None  # playing position in units
		self._left = 0.0
		self._unit = 0.0
		self.bind("<Configure>", lambda _e: self.redraw(), add="+")

	def set_text(self, text: str, segments: list[Segment]) -> None:
		self._letters = "".join(text.split())
		self._segments = segments
		self._position = None
		self.redraw()

	def highlight(self, kind: str | None) -> None:
		self._highlighted = kind
		self.redraw()

	def set_position(self, units: float | None) -> None:
		"""Move the playhead; None removes it. Only recolours, so it is cheap per frame."""
		self._position = units
		self._recolor()

	def redraw(self) -> None:
		self.delete("all")
		width, height = self.winfo_width(), self.winfo_height()
		if not self._segments or width < 50:
			return
		self._unit = min(width * 0.94 / self._segments[-1].end, height * 0.24)
		self._left = (width - self._unit * self._segments[-1].end) / 2
		middle, half = height * 0.42, max(self._unit, 8) / 2
		small = (resolve_font_family("sans"), -max(11, round(height * 0.13)), "bold")
		for index, segment in enumerate(self._segments):
			x0, x1 = self._x(segment.start), self._x(segment.end)
			tag = f"s{index}"
			if segment.kind == "dot":
				self.create_oval(x0, middle - half, x1, middle + half, width=0, tags=tag)
			elif segment.kind == "dash":
				self.create_rectangle(x0, middle - half, x1, middle + half, width=0, tags=tag)
			else:
				self.create_rectangle(x0, middle - 1, x1, middle + 1, width=0, tags=tag)
			if segment.kind == self._highlighted:
				self.create_text(
					(x0 + x1) / 2,
					height * 0.12,
					text=segment.units,
					font=small,
					fill=accent_color(),
				)
		font = (resolve_font_family("mono"), -max(13, round(height * 0.2)), "bold")
		for index, letter in enumerate(self._letters):
			own = [segment for segment in self._segments if segment.letter == index]
			if own:
				center = (self._x(own[0].start) + self._x(own[-1].end)) / 2
				self.create_text(
					center, height * 0.82, text=letter, font=font, fill=get_colors().text_primary
				)
		self.create_line(0, 0, 0, 0, fill=get_colors().text_primary, width=2, tags="playhead")
		self._recolor()

	def _x(self, units: float) -> float:
		return self._left + units * self._unit

	def _recolor(self) -> None:
		signal = get_colors().text_muted
		if self._highlighted or self._position is not None:
			signal = blend(self._background, signal, 0.35)
		silence = blend(self._background, get_colors().text_muted, 0.25)
		for index, segment in enumerate(self._segments):
			color = signal if segment.is_signal else silence
			played = self._position is not None and segment.start <= self._position
			if segment.kind == self._highlighted or (played and segment.is_signal):
				color = accent_color()
			self.itemconfigure(f"s{index}", fill=color)
		if self._position is None:
			self.itemconfigure("playhead", state="hidden")
		else:
			x, height = self._x(self._position), self.winfo_height()
			self.itemconfigure("playhead", state="normal")
			self.coords("playhead", x, height * 0.2, x, height * 0.64)


class IntroductionView:
	"""An interactive timing demo, the five timing rules, and shortcuts to the exercises."""

	def __init__(self, root, nav: Navigator, audio_player) -> None:
		self.root = root
		self.nav = nav
		self.audio = audio_player
		self._morse = ""
		self._first_run_job: str | None = None
		self._playing: Animation | None = None

	def show(self) -> None:
		self._playing = None
		if self._first_run_job is not None:
			self.root.after_cancel(self._first_run_job)
		for widget in self.root.winfo_children():
			widget.destroy()
		page = make_page(
			self.root,
			title=t("home.tutvustus"),
			subtitle=t("intro.subtitle"),
			back=(t("common.tagasi_avalehele"), lambda: self._leave(self.nav.home)),
		)
		page.footer.grid_remove()
		page.body.grid_configure(pady=(8, 28))
		page.body.grid_rowconfigure(0, weight=3)
		page.body.grid_rowconfigure(3, weight=2)
		self._build_demo(page.body).grid(row=0, column=0, sticky="nsew")
		self._build_rules(page.body).grid(row=1, column=0, sticky="ew", pady=(16, 0))
		make_label(
			page.body, t("intro.next"), font=font_callout(), text_color=accent_color(), anchor="w"
		).grid(row=2, column=0, sticky="w", pady=(20, 8))
		self._build_shortcuts(page.body).grid(row=3, column=0, sticky="nsew")
		self._set_text(EXAMPLE)
		# One silent run after the screen has slid in shows how the timeline is read.
		self._first_run_job = self.root.after(500, self._first_run)

	# Demo -----------------------------------------------------------------------

	def _build_demo(self, parent) -> ctk.CTkFrame:
		colors = get_colors()
		panel = make_frame(parent, fg_color=colors.section_bg, corner_radius=20)
		panel.grid_columnconfigure(0, weight=1)
		panel.grid_rowconfigure(1, weight=1)
		controls = make_frame(panel)
		controls.grid(row=0, column=0, pady=(20, 4))
		self.entry = make_entry(
			controls, font=font_mono(26), width=300, placeholder_text=t("intro.entry")
		)
		self.entry.insert(0, EXAMPLE)
		self.entry.grid(row=0, column=0, padx=(0, 16))
		self.entry.bind("<KeyRelease>", lambda _e: self._on_typed())
		self.entry.bind("<Return>", lambda _e: self._play())
		self.play_button = make_button(controls, t("intro.listen"), command=self._toggle)
		self.play_button.grid(row=0, column=1)
		self.timeline = TimelineCanvas(panel)
		self.timeline.grid(row=1, column=0, sticky="nsew", padx=24)
		self.message = make_label(panel, "", font=font_muted(), text_color=colors.text_muted)
		self.message.grid(row=2, column=0, pady=(0, 14))
		return panel

	def _on_typed(self) -> None:
		text = self.entry.get()
		if len(text) > MAX_LENGTH:
			self.entry.delete(MAX_LENGTH, "end")
			text = text[:MAX_LENGTH]
		self._set_text(text)

	def _set_text(self, text: str) -> None:
		"""Draw *text*; the last valid drawing stays while a character isn't supported."""
		text = text.upper().strip()
		try:
			morse = convert_text_to_morse(text) if text else ""
		except MorseTrainerError as error:
			self.message.configure(text=str(error), text_color=get_colors().error_text)
			return
		self.message.configure(text=t("intro.hint"), text_color=get_colors().text_muted)
		if morse != self._morse or not self.timeline.find_all():
			self._stop()
			self._morse = morse
			self.timeline.set_text(text, build_timeline(morse))
			self.play_button.configure(state="normal" if morse else "disabled")

	def _first_run(self) -> None:
		self._first_run_job = None
		if self._playing is None and self.timeline.winfo_ismapped():
			self._run()

	def _toggle(self) -> None:
		if self._playing is not None and self.play_button.cget("text") == t("intro.stop"):
			self._stop()
		else:
			self._play()

	def _play(self) -> None:
		if self._morse:
			self._stop()
			self.audio.play_morse(self._morse, wpm=DEMO_WPM)
			self.play_button.configure(text=t("intro.stop"))
			self._run()

	def _run(self) -> None:
		"""Move the playhead over the timeline at the speed of the sound."""
		segments = build_timeline(self._morse)
		total = segments[-1].end

		def step(progress: float) -> None:
			self.timeline.set_position(progress * total)
			current = next((s.kind for s in segments if progress * total < s.end), None)
			self._light_rule(current)

		self._playing = animate(
			self.timeline, round(total * _UNIT_MS), step, self._stop, easing=lambda x: x
		)

	def _stop(self) -> None:
		if self._playing is not None:
			self._playing.cancel()
			self._playing = None
			self.audio.stop()
		self.timeline.set_position(None)
		self.play_button.configure(text=t("intro.listen"))
		self._light_rule(None)

	def _leave(self, go: Callable[[], None]) -> None:
		self._stop()
		go()

	# Timing rules ---------------------------------------------------------------

	def _build_rules(self, parent) -> ctk.CTkFrame:
		"""Five cards; pointing at one shows its segments on the timeline."""
		colors = get_colors()
		names = {
			"dot": t("intro.dot"),
			"dash": t("intro.dash"),
			"gap": t("intro.gap"),
			"letter_gap": t("intro.letter_gap"),
			"word_gap": t("intro.word_gap"),
		}
		row = make_frame(parent)
		self._rules: dict[str, ctk.CTkFrame] = {}
		self._lit: str | None = None
		for column, (kind, name) in enumerate(names.items()):
			row.grid_columnconfigure(column, weight=1, uniform="rule")
			card = make_frame(
				row,
				fg_color=colors.section_bg,
				corner_radius=16,
				border_width=2,
				border_color=colors.card_border,
			)
			card.grid(row=0, column=column, sticky="ew", padx=(0 if column == 0 else 12, 0))
			units = UNITS[kind]
			length = t("intro.one_unit") if units == 1 else t("intro.units", count=units)
			title = make_label(card, name, font=font_body())
			title.pack(pady=(12, 0))
			value = make_label(card, length, font=font_callout(), text_color=accent_color())
			value.pack(pady=(0, 12))
			for widget in (card, title, value):
				widget.bind("<Enter>", lambda _e, k=kind: self._point_at(k), add="+")
				widget.bind("<Leave>", lambda _e: self._point_at(None), add="+")
			self._rules[kind] = card
		return row

	def _point_at(self, kind: str | None) -> None:
		self.timeline.highlight(kind)
		self._light_rule(kind)

	def _light_rule(self, kind: str | None) -> None:
		if kind == self._lit:
			return
		for name, color in ((self._lit, get_colors().card_border), (kind, accent_color())):
			if name is not None:
				self._rules[name].configure(border_color=color)
		self._lit = kind

	# Shortcuts ------------------------------------------------------------------

	def _build_shortcuts(self, parent) -> ctk.CTkFrame:
		"""Clickable tiles that lead straight to each exercise."""
		colors = get_colors()
		grid = make_frame(parent)
		tiles = (
			(t("home.ope_cards"), t("hub.cards_description"), self.nav.flashcards),
			(t("home.koch"), t("hub.koch_description"), self.nav.koch),
			(t("home.translation"), t("hub.translation_description"), self.nav.translation),
			(t("home.keyer"), t("hub.keyer_description"), self.nav.keyer),
			(t("home.test"), t("home.caption_test"), self.nav.test),
			(t("home.sandbox"), t("home.caption_sandbox"), self.nav.translation_sandbox),
		)
		for index, (name, description, go) in enumerate(tiles):
			row, column = divmod(index, 3)
			grid.grid_rowconfigure(row, weight=1, uniform="tile")
			grid.grid_columnconfigure(column, weight=1, uniform="tile")
			tile = make_frame(
				grid,
				fg_color=colors.section_bg,
				corner_radius=16,
				border_width=2,
				border_color=colors.card_border,
			)
			tile.grid(
				row=row,
				column=column,
				sticky="nsew",
				padx=(0 if column == 0 else 12, 0),
				pady=(0 if row == 0 else 12, 0),
			)
			content = make_frame(tile)
			content.place(relx=0.5, rely=0.5, anchor="center", relwidth=0.92)
			title = make_label(content, f"{name}  →", font=font_callout(), anchor="w")
			title.pack(fill="x")
			text = make_label(
				content,
				description,
				font=font_muted(),
				text_color=colors.text_muted,
				justify="left",
				anchor="w",
				wraplength=440,
			)
			text.pack(fill="x")
			make_clickable(tile, lambda go=go: self._leave(go), content, title, text)
		return grid


__all__ = ["IntroductionView", "TimelineCanvas"]
