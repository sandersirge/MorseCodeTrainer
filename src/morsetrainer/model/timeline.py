"""Morse as a row of segments measured in time units, for drawing its rhythm."""

from __future__ import annotations

from dataclasses import dataclass

from ..utils.morse_translator import split_morse_words

# Length of every kind of segment, in units (one unit = one dot).
UNITS = {"dot": 1, "dash": 3, "gap": 1, "letter_gap": 3, "word_gap": 7}


@dataclass(frozen=True)
class Segment:
	"""One signal or silence; *letter* counts letters from 0 and is None between them."""

	kind: str
	start: int
	letter: int | None = None

	@property
	def units(self) -> int:
		return UNITS[self.kind]

	@property
	def end(self) -> int:
		return self.start + self.units

	@property
	def is_signal(self) -> bool:
		return self.kind in ("dot", "dash")


def build_timeline(morse: str) -> list[Segment]:
	"""The signals and silences of *morse* in order, with standard 1 / 3 / 7 spacing."""
	segments: list[Segment] = []

	def add(kind: str, letter: int | None = None) -> None:
		segments.append(Segment(kind, segments[-1].end if segments else 0, letter))

	letter_index = 0
	for word_index, letters in enumerate(split_morse_words(morse)):
		if word_index:
			add("word_gap")
		for position, letter in enumerate(letters):
			if position:
				add("letter_gap")
			for signal_index, signal in enumerate(letter):
				if signal_index:
					add("gap", letter_index)
				add("dot" if signal == "." else "dash", letter_index)
			letter_index += 1
	return segments


__all__ = ["UNITS", "Segment", "build_timeline"]
