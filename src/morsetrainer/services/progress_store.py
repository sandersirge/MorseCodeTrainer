"""Saved training progress: per-character results, Koch level, practice days and audio settings.

Stored as JSON in the user's data folder, so it survives restarts and app
updates:

- Windows: %APPDATA%/MorseCodeTrainer/progress.json
- macOS:   ~/Library/Application Support/MorseCodeTrainer/progress.json
- Linux:   $XDG_DATA_HOME (or ~/.local/share)/MorseCodeTrainer/progress.json
"""

from __future__ import annotations

import json
import logging
import os
import sys
from dataclasses import asdict, dataclass
from datetime import date, timedelta
from pathlib import Path
from typing import Any

from ..utils.morse_translator import comparable_text
from .audio_settings import AudioSettings

_log = logging.getLogger(__name__)
_FILE_VERSION = 1
# Characters never practised count as fairly weak so they still come up.
_UNSEEN_WEAKNESS = 0.5


def default_data_dir() -> Path:
	if sys.platform == "win32":
		base = Path(os.environ.get("APPDATA") or Path.home() / "AppData" / "Roaming")
	elif sys.platform == "darwin":
		base = Path.home() / "Library" / "Application Support"
	else:
		base = Path(os.environ.get("XDG_DATA_HOME") or Path.home() / ".local" / "share")
	return base / "MorseCodeTrainer"


def _count(value: Any) -> int:
	"""A saved counter, or 0 if it is damaged."""
	return value if isinstance(value, int) and value > 0 else 0


def _date(value: Any) -> date | None:
	"""A saved day, or None if it is missing or damaged."""
	try:
		return date.fromisoformat(value)
	except (TypeError, ValueError):
		return None


@dataclass
class CharStats:
	correct: int = 0
	wrong: int = 0

	@property
	def attempts(self) -> int:
		return self.correct + self.wrong

	@property
	def accuracy(self) -> float | None:
		return self.correct / self.attempts if self.attempts else None


class ProgressStore:
	"""Keeps progress in memory and writes it to disk after every change.

	Results are stored per Morse code, so Õ and Ö share theirs.
	"""

	def __init__(self, path: Path | None = None, *, autosave: bool = True) -> None:
		self.path = path or default_data_dir() / "progress.json"
		self._autosave = autosave
		self._chars: dict[str, CharStats] = {}
		self._koch_level = 2
		self._last_practice: date | None = None
		self._practice_streak = 0
		self._audio: dict[str, float] | None = None
		self._load()

	# Per-character results --------------------------------------------------

	def record(self, char: str, correct: bool) -> None:
		stats = self._stats_for_update(char)
		if correct:
			stats.correct += 1
		else:
			stats.wrong += 1
		self._save()

	def record_many(self, results: dict[str, tuple[int, int]]) -> None:
		"""Add (correct, wrong) counts for several characters at once."""
		for char, (correct, wrong) in results.items():
			stats = self._stats_for_update(char)
			stats.correct += correct
			stats.wrong += wrong
		self._save()

	def _stats_for_update(self, char: str) -> CharStats:
		return self._chars.setdefault(comparable_text(char), CharStats())

	def stats(self, char: str) -> CharStats:
		return self._chars.get(comparable_text(char), CharStats())

	def weakness(self, char: str) -> float:
		"""0 = always right, 1 = always wrong; characters not practised yet count as 0.5.

		A character needs a few attempts before a perfect score counts fully,
		so one lucky answer doesn't hide it.
		"""
		stats = self.stats(char)
		if stats.attempts == 0:
			return _UNSEEN_WEAKNESS
		confidence = min(1.0, stats.attempts / 5)
		error_rate = stats.wrong / stats.attempts
		return confidence * error_rate + (1 - confidence) * _UNSEEN_WEAKNESS

	def weakest(self, chars: list[str], count: int = 5) -> list[str]:
		practised = [c for c in chars if self.stats(c).attempts]
		return sorted(practised, key=self.weakness, reverse=True)[:count]

	# Koch lessons -----------------------------------------------------------

	@property
	def koch_level(self) -> int:
		"""How many Koch characters are unlocked (starts at 2)."""
		return self._koch_level

	def set_koch_level(self, level: int) -> None:
		self._koch_level = max(2, level)
		self._save()

	# Daily practice ---------------------------------------------------------

	def practised_on(self, day: date) -> bool:
		return self._last_practice == day

	def practice_streak(self, today: date) -> int:
		"""Days in a row; still counts until the end of the day after the last practice."""
		if self._last_practice in (today, today - timedelta(days=1)):
			return self._practice_streak
		return 0

	def add_practice_day(self, today: date) -> None:
		if not self.practised_on(today):
			self._practice_streak = self.practice_streak(today) + 1
			self._last_practice = today
			self._save()

	# Audio settings ---------------------------------------------------------

	def audio_settings(self) -> AudioSettings | None:
		if not self._audio:
			return None
		try:
			return AudioSettings(**self._audio)
		except TypeError:
			return None

	def save_audio_settings(self, settings: AudioSettings) -> None:
		self._audio = asdict(settings)
		self._save()

	@property
	def has_progress(self) -> bool:
		"""Whether there is anything for ``reset`` to delete."""
		return bool(self._chars) or self._koch_level > 2 or self._last_practice is not None

	def reset(self) -> None:
		"""Delete results, Koch level and practice days; the audio settings stay."""
		self._chars.clear()
		self._koch_level = 2
		self._last_practice = None
		self._practice_streak = 0
		self._save()

	# Persistence --------------------------------------------------------------

	def _load(self) -> None:
		"""Read the file, checking every field: a damaged one keeps its default."""
		try:
			data = json.loads(self.path.read_text(encoding="utf-8"))
		except FileNotFoundError:
			return
		except (OSError, ValueError):
			_log.warning("Progress file unreadable, starting fresh: %s", self.path)
			return
		if not isinstance(data, dict):
			_log.warning("Progress file has no progress in it, starting fresh: %s", self.path)
			return
		characters = data.get("characters")
		for char, saved in characters.items() if isinstance(characters, dict) else ():
			if isinstance(saved, dict):
				# Adds up, because older files can hold separate results for Õ and Ö.
				stats = self._stats_for_update(char)
				stats.correct += _count(saved.get("correct"))
				stats.wrong += _count(saved.get("wrong"))
		self._koch_level = max(2, _count(data.get("koch_level")))
		practice = data.get("practice")
		if isinstance(practice, dict):
			self._last_practice = _date(practice.get("last_day"))
			self._practice_streak = _count(practice.get("streak")) if self._last_practice else 0
		audio = data.get("audio")
		self._audio = audio if isinstance(audio, dict) else None

	def _save(self) -> None:
		if not self._autosave:
			return
		data = {
			"version": _FILE_VERSION,
			"koch_level": self._koch_level,
			"characters": {c: asdict(s) for c, s in sorted(self._chars.items())},
			"practice": {
				"last_day": self._last_practice.isoformat() if self._last_practice else None,
				"streak": self._practice_streak,
			},
			"audio": self._audio,
		}
		try:
			self.path.parent.mkdir(parents=True, exist_ok=True)
			# Write to a temp file and swap it in, so a crash can't leave half a file.
			tmp = self.path.with_suffix(".tmp")
			tmp.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
			tmp.replace(self.path)
		except OSError:
			_log.warning("Could not save progress to %s", self.path, exc_info=True)


__all__ = ["CharStats", "ProgressStore", "default_data_dir"]
