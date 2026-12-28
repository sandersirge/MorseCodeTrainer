"""Daily practice and the progress overview."""

from __future__ import annotations

import random
import time
from collections.abc import Callable
from dataclasses import dataclass
from datetime import date

from ..model.practice import (
	ALL_CHARACTERS,
	FOCUS_COUNT,
	MORSE_BY_CHAR,
	SESSION_SECONDS,
	PracticeQuestion,
	PracticeSession,
	character_status,
	focus_characters,
)
from ..services.progress_store import ProgressStore

_WEAKEST_SHOWN = 5


@dataclass(frozen=True)
class CharacterProgress:
	char: str
	morse: str
	correct: int
	wrong: int
	status: str  # new, learning or known


@dataclass(frozen=True)
class ProgressOverview:
	characters: list[CharacterProgress]
	weakest: list[str]  # the worst first; only characters that aren't known yet
	known: int
	accuracy: float | None
	streak: int
	done_today: bool


@dataclass(frozen=True)
class PracticeState:
	question: PracticeQuestion | None  # None when the session is over
	result: bool | None
	answered: int
	correct: int
	missed: list[str]
	completed: bool  # the whole practice time was used


class PracticePresenter:
	"""Runs the sessions, saves every answer and counts the days in a row."""

	def __init__(
		self,
		progress: ProgressStore,
		rng: random.Random | None = None,
		*,
		clock: Callable[[], float] = time.monotonic,
		today: Callable[[], date] = date.today,
	) -> None:
		self._progress = progress
		self._rng = rng or random.Random()
		self._clock = clock
		self._today = today
		self._session: PracticeSession | None = None
		self._completed = False

	def overview(self) -> ProgressOverview:
		characters = []
		for char in ALL_CHARACTERS:
			stats = self._progress.stats(char)
			status = character_status(stats.attempts, self._progress.weakness(char))
			characters.append(
				CharacterProgress(char, MORSE_BY_CHAR[char], stats.correct, stats.wrong, status)
			)
		learning = [item.char for item in characters if item.status == "learning"]
		attempts = sum(item.correct + item.wrong for item in characters)
		return ProgressOverview(
			characters=characters,
			weakest=self._progress.weakest(learning, _WEAKEST_SHOWN),
			known=sum(item.status == "known" for item in characters),
			accuracy=sum(item.correct for item in characters) / attempts if attempts else None,
			streak=self._progress.practice_streak(self._today()),
			done_today=self._progress.practised_on(self._today()),
		)

	@property
	def has_progress(self) -> bool:
		return self._progress.has_progress

	def reset_progress(self) -> None:
		self._progress.reset()

	def start(self, *, with_sound: bool) -> PracticeState:
		weakest = self._progress.weakest(list(ALL_CHARACTERS), FOCUS_COUNT)
		self._session = PracticeSession(
			focus_characters(weakest), self._progress.weakness, self._rng, with_sound=with_sound
		)
		self._completed = False
		return self.next()

	def next(self) -> PracticeState:
		session = self._require_session()
		if session.ask(self._clock()) is None and not self._completed:
			self._completed = True
			self._progress.add_practice_day(self._today())
		return self.current_state()

	def answer(self, given: str) -> PracticeState:
		session = self._require_session()
		result = session.answer(given)
		if result is not None and session.question is not None:
			self._progress.record(session.question.char, result)
		return self.current_state()

	def remaining(self) -> float:
		return self._session.remaining(self._clock()) if self._session else SESSION_SECONDS

	def current_state(self) -> PracticeState:
		session = self._require_session()
		return PracticeState(
			question=session.question,
			result=session.result,
			answered=session.answered,
			correct=session.correct,
			missed=list(session.missed),
			completed=self._completed,
		)

	def _require_session(self) -> PracticeSession:
		if self._session is None:
			raise RuntimeError("start() has not been called")
		return self._session


__all__ = ["CharacterProgress", "PracticePresenter", "PracticeState", "ProgressOverview"]
