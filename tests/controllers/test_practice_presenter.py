"""Daily practice sessions, saved results, the streak and the overview."""

import random
from datetime import date, timedelta

import pytest

from morsetrainer.controllers.practice_controller import PracticePresenter
from morsetrainer.services.progress_store import ProgressStore

TODAY = date(2026, 12, 31)


class Clock:
	now = 0.0

	def __call__(self):
		return self.now


@pytest.fixture
def store(tmp_path):
	return ProgressStore(tmp_path / "p.json")


@pytest.fixture
def clock():
	return Clock()


@pytest.fixture
def presenter(store, clock):
	return PracticePresenter(store, random.Random(1), clock=clock, today=lambda: TODAY)


def test_answers_are_saved(presenter, store):
	question = presenter.start(with_sound=True).question
	state = presenter.answer(question.morse if question.kind == "write" else question.char)
	assert state.result is True
	assert store.stats(question.char).correct == 1
	missed = presenter.next().question.char
	assert presenter.answer("").missed == [missed]
	assert store.stats(missed).wrong == 1


def test_full_session_counts_the_day(presenter, store, clock):
	state = presenter.start(with_sound=False)
	while state.question:
		assert not store.practised_on(TODAY)
		clock.now += 15
		state = presenter.next()
	assert state.completed
	assert presenter.remaining() == 0
	assert presenter.overview().done_today
	presenter.next()
	assert presenter.overview().streak == 1


def test_leaving_early_does_not_count(presenter, store):
	presenter.start(with_sound=False)
	assert not presenter.current_state().completed
	assert presenter.overview().streak == 0


def test_new_session_starts_from_zero(presenter):
	presenter.start(with_sound=False)
	presenter.answer("")
	state = presenter.start(with_sound=False)
	assert (state.answered, state.missed) == (0, [])


def test_not_started(presenter):
	with pytest.raises(RuntimeError):
		presenter.next()


def test_overview(presenter, store):
	empty = presenter.overview()
	assert (empty.known, empty.accuracy, empty.weakest) == (0, None, [])
	store.record_many({"K": (9, 0), "M": (1, 1), "R": (0, 8)})
	overview = presenter.overview()
	assert overview.weakest == ["R", "M"]  # K is known already
	assert overview.known == 1
	assert overview.accuracy == pytest.approx(10 / 19)


def test_streak(store):
	for offset in (-2, -1, -1, 0):
		store.add_practice_day(TODAY + timedelta(days=offset))
	saved = ProgressStore(store.path)
	assert saved.practice_streak(TODAY) == 3
	assert saved.practice_streak(TODAY + timedelta(days=1)) == 3
	assert saved.practice_streak(TODAY + timedelta(days=2)) == 0
	saved.add_practice_day(TODAY + timedelta(days=5))
	assert saved.practice_streak(TODAY + timedelta(days=5)) == 1


@pytest.mark.parametrize("practice", ["5", '{"last_day": 7, "streak": 4}', '{"last_day": "x"}'])
def test_damaged_practice_data_is_ignored(store, practice):
	store.path.write_text(f'{{"koch_level": 6, "practice": {practice}}}', encoding="utf-8")
	loaded = ProgressStore(store.path)
	assert loaded.practice_streak(TODAY) == 0
	assert loaded.koch_level == 6
