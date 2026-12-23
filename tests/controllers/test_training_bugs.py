"""Regression tests for bugs found in the 2026-12 code review (docs/CODE_REVIEW.md)."""

import random

import pytest

from morsetrainer.controllers.keyer_controller import KeyerPresenter
from morsetrainer.controllers.koch_controller import KochPresenter
from morsetrainer.controllers.translation_controller import TranslationPresenter
from morsetrainer.model.translation_session import TranslationSession
from morsetrainer.resources.word_list import WORDS_ET
from morsetrainer.services.audio_settings import AudioSettings, AudioSettingsStore
from morsetrainer.services.progress_store import ProgressStore
from morsetrainer.utils.morse_translator import convert_text_to_morse

UNIT = 0.06  # one dot at 20 WPM


@pytest.fixture
def progress(tmp_path):
	return ProgressStore(tmp_path / "progress.json")


def _translation_presenter(text, progress):
	morse = convert_text_to_morse(text)
	return TranslationPresenter(
		TranslationSession([morse], [text]), TranslationSession([text], [morse]), progress=progress
	)


def _key_perfectly(presenter, text):
	now = 0.0
	for letter in convert_text_to_morse(text).split():
		for symbol in letter:
			presenter.key_down(now)
			now += UNIT if symbol == "." else 3 * UNIT
			presenter.key_up(now)
			now += UNIT
		now += 2 * UNIT
	presenter.tick(now + 1)


@pytest.mark.parametrize("word", sorted(set(WORDS_ET)))
def test_every_drill_word_can_be_keyed_correctly(word):
	store = AudioSettingsStore(AudioSettings(wpm=20, effective_wpm=20))
	presenter = KeyerPresenter(store, [word], rng=random.Random(0))
	_key_perfectly(presenter, word)
	assert presenter.check().correct


@pytest.mark.parametrize("answer", ["söna", "SÕNA"])
def test_o_with_tilde_can_be_answered_as_the_letter_it_decodes_to(progress, answer):
	presenter = _translation_presenter("sõna", progress)
	presenter.start("morse_to_text")
	assert presenter.check_answer(answer)[0]
	assert (progress.stats("Õ").correct, progress.stats("Õ").wrong) == (1, 0)
	assert progress.stats("Ö") == progress.stats("Õ")


def test_koch_exercise_counts_once(progress):
	presenter = KochPresenter(progress, random.Random(1))
	presenter.new_exercise()
	first = presenter.check(presenter.exercise_text)
	attempts = progress.stats("K").attempts
	assert presenter.check(presenter.exercise_text) == first
	assert progress.koch_level == 3
	assert progress.stats("K").attempts == attempts


def test_both_translation_directions_are_scored(progress):
	presenter = _translation_presenter("ema", progress)
	presenter.start("morse_to_text")
	presenter.check_answer("ema")
	presenter.start("text_to_morse")
	presenter.check_answer(convert_text_to_morse("ema"))
	assert progress.stats("E").attempts == 2
