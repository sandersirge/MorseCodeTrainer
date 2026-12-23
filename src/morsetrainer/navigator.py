"""Navigation abstraction for screen routing.

Views receive a single Navigator instance instead of individual callback
arguments, making navigation intent explicit and adding a screen trivial.
"""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass


@dataclass(frozen=True)
class Navigator:
	"""Named navigation callbacks shared across all views."""

	home: Callable[[], None]
	introduction: Callable[[], None]
	flashcards: Callable[[], None]
	translation: Callable[[], None]
	translation_sandbox: Callable[[], None]
	test: Callable[[], None]
	exit: Callable[[], None]
	reset_translation: Callable[[], None]
	koch: Callable[[], None] = lambda: None
	keyer: Callable[[], None] = lambda: None
	# Two-level home menu: Õpe (flashcards, Koch) and Harjutused (translation, keyer)
	learn_hub: Callable[[], None] = lambda: None
	practice_hub: Callable[[], None] = lambda: None
	# Daily practice and the per-character overview
	practice: Callable[[], None] = lambda: None
	progress: Callable[[], None] = lambda: None
