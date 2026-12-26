"""Morse as a row of time segments."""

from morsetrainer.model.timeline import build_timeline


def test_spacing_follows_the_1_3_7_rule():
	segments = build_timeline(".- .   -")
	assert [(s.kind, s.units) for s in segments] == [
		("dot", 1),
		("gap", 1),
		("dash", 3),
		("letter_gap", 3),
		("dot", 1),
		("word_gap", 7),
		("dash", 3),
	]


def test_segments_follow_each_other_and_know_their_letter():
	segments = build_timeline(".- .   -")
	assert [s.start for s in segments] == [0, *(s.end for s in segments[:-1])]
	assert [s.letter for s in segments] == [0, 0, 0, None, 1, None, 2]


def test_paris_is_the_standard_50_unit_word():
	# The WPM scale is defined by it: 43 units and the 7-unit gap after the word.
	assert build_timeline(".--. .- .-. .. ...")[-1].end + 7 == 50


def test_no_morse_no_segments():
	assert build_timeline("") == []
