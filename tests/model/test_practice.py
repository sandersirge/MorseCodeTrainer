"""Daily practice: which characters, the questions and the time limit."""

import random

import pytest

from morsetrainer.model.practice import (
	MIN_FOCUS_COUNT,
	SESSION_SECONDS,
	PracticeQuestion,
	PracticeSession,
	character_status,
	focus_characters,
)


def _session(chars="KMU", weakness=lambda _c: 0.5, **options):
	return PracticeSession(list(chars), weakness, random.Random(1), **options)


def test_beginner_gets_the_first_koch_characters():
	assert focus_characters([]) == ["K", "M", "U", "R", "E"]
	assert focus_characters(["M"])[:2] == ["M", "K"]
	assert len(focus_characters(["M"])) == MIN_FOCUS_COUNT


def test_weakest_characters_are_not_diluted():
	assert focus_characters(list("ABCDEFGHIJ")) == list("ABCDEFGH")


@pytest.mark.parametrize(
	"attempts, weakness, status",
	[(0, 0.5, "new"), (5, 0.5, "learning"), (5, 0.0, "known")],
)
def test_character_status(attempts, weakness, status):
	assert character_status(attempts, weakness) == status


@pytest.mark.parametrize(
	"kind, given, right",
	[
		("read", " ö ", True),
		("listen", "õ", True),  # same code as ö
		("read", "---.", False),
		("write", "---.", True),
		("write", "ö", False),
		("read", "", False),
	],
)
def test_accepted_answers(kind, given, right):
	assert PracticeQuestion(kind, "Ö").accepts(given) is right


def test_no_listening_without_sound_and_no_repeats():
	session = _session(with_sound=False)
	asked = [session.ask(0) for _ in range(60)]
	assert {q.kind for q in asked} == {"read", "write"}
	assert all(a.char != b.char for a, b in zip(asked, asked[1:]))


def test_weak_characters_come_up_more_often():
	session = _session(weakness=lambda c: float(c == "U"))
	asked = [session.ask(0).char for _ in range(200)]
	assert asked.count("U") > asked.count("K") + asked.count("M") - 20


def test_a_question_counts_once():
	session = _session()
	assert session.answer("K") is None  # nothing asked yet
	question = session.ask(0)
	assert session.answer("") is False
	assert session.answer(question.char) is None
	assert (session.answered, session.correct, session.missed) == (1, 0, [question.char])


def test_long_pauses_use_only_twenty_seconds():
	session = _session()
	session.ask(0)
	assert session.remaining(5) == SESSION_SECONDS - 5
	assert session.remaining(9999) == SESSION_SECONDS - 20


def test_session_ends_when_the_time_is_used():
	session = _session()
	questions = sum(session.ask(now) is not None for now in range(0, 1000, 10))
	assert questions == 30
	assert session.remaining(5000) == 0
