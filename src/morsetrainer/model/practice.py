"""Daily practice: five minutes of short questions about the characters that need it most."""

from __future__ import annotations

import random
from collections.abc import Callable, Sequence
from dataclasses import dataclass

from ..resources.constants import LETTER_MORSE_PAIRS, NUMBER_TO_MORSE_MAP, SYMBOL_TO_MORSE_MAP
from ..utils.morse_translator import comparable_text, normalize_morse
from .training import KOCH_ORDER

MORSE_BY_CHAR: dict[str, str] = {
	char.upper(): morse
	for char, morse in (
		*LETTER_MORSE_PAIRS,
		*NUMBER_TO_MORSE_MAP.items(),
		*SYMBOL_TO_MORSE_MAP.items(),
	)
}
ALL_CHARACTERS: tuple[str, ...] = tuple(MORSE_BY_CHAR)

SESSION_SECONDS = 300
# Longer pauses don't use up practice time, so walking away can't finish a session.
MAX_QUESTION_SECONDS = 20
FOCUS_COUNT = 8  # characters in one session
MIN_FOCUS_COUNT = 5  # a beginner's session is filled up with new characters
KNOWN_WEAKNESS = 0.15  # below this a character counts as known

QUESTION_KINDS = ("read", "listen", "write")


def character_status(attempts: int, weakness: float) -> str:
	"""``new`` (never practised), ``learning`` or ``known``."""
	if attempts == 0:
		return "new"
	return "known" if weakness < KNOWN_WEAKNESS else "learning"


def focus_characters(weakest: Sequence[str]) -> list[str]:
	"""What to practise: the *weakest* practised characters, plus new ones for beginners."""
	chosen = list(weakest[:FOCUS_COUNT])
	new = (char for char in KOCH_ORDER if char not in chosen)
	while len(chosen) < MIN_FOCUS_COUNT:
		chosen.append(next(new))
	return chosen


@dataclass(frozen=True)
class PracticeQuestion:
	"""``read``: Morse is shown. ``listen``: it is played. ``write``: the character is shown."""

	kind: str
	char: str

	@property
	def morse(self) -> str:
		return MORSE_BY_CHAR[self.char]

	def accepts(self, given: str) -> bool:
		if self.kind == "write":
			return normalize_morse(given) == self.morse
		return comparable_text(given) == comparable_text(self.char)


class PracticeSession:
	"""Asks questions until the practice time is used up. Times are in seconds."""

	def __init__(
		self,
		chars: Sequence[str],
		weakness: Callable[[str], float],
		rng: random.Random,
		*,
		with_sound: bool = True,
	) -> None:
		self._chars = list(chars)
		self._weakness = weakness
		self._rng = rng
		self._kinds = [kind for kind in QUESTION_KINDS if with_sound or kind != "listen"]
		self._spent = 0.0
		self._asked_at = 0.0
		self.question: PracticeQuestion | None = None
		self.result: bool | None = None  # of the current question
		self.answered = 0
		self.correct = 0
		self.missed: list[str] = []

	def remaining(self, now: float) -> float:
		current = min(now - self._asked_at, MAX_QUESTION_SECONDS) if self.question else 0.0
		return max(0.0, SESSION_SECONDS - self._spent - current)

	def ask(self, now: float) -> PracticeQuestion | None:
		"""The next question, or None when the time is up. Never the same character twice."""
		remaining = self.remaining(now)
		self._spent = SESSION_SECONDS - remaining
		previous = self.question.char if self.question else None
		self.question = self.result = None
		if remaining <= 0:
			return None
		chars = [char for char in self._chars if char != previous]
		weights = [0.1 + self._weakness(char) for char in chars]
		self.question = PracticeQuestion(
			self._rng.choice(self._kinds), self._rng.choices(chars, weights=weights)[0]
		)
		self._asked_at = now
		return self.question

	def answer(self, given: str) -> bool | None:
		"""Mark the answer; None if there is nothing to answer. An empty one means "don't know"."""
		if self.question is None or self.result is not None:
			return None
		self.result = self.question.accepts(given)
		self.answered += 1
		self.correct += self.result
		if not self.result and self.question.char not in self.missed:
			self.missed.append(self.question.char)
		return self.result


__all__ = [
	"ALL_CHARACTERS",
	"MORSE_BY_CHAR",
	"SESSION_SECONDS",
	"PracticeQuestion",
	"PracticeSession",
	"character_status",
	"focus_characters",
]
