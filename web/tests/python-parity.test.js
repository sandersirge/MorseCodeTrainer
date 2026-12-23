/** The ported logic must give the same results as the Python code (see tools/export_data.py). */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { morseEvents } from "../js/audio.js";
import { morseToText, normalizeMorse, textToMorse } from "../js/morse.js";
import { overview, focusCharacters, ALL_CHARACTERS } from "../js/practice.js";
import { Progress } from "../js/progress.js";
import { scoreAnswer, scoreCopy } from "../js/scoring.js";
import { buildTimeline } from "../js/timeline.js";

const fixtures = JSON.parse(readFileSync(new URL("./fixtures.json", import.meta.url), "utf8"));

test("text to Morse", () => {
	for (const [text, morse] of fixtures.encode) assert.equal(textToMorse(text), morse);
});

test("Morse to text", () => {
	for (const [morse, text, normalized] of fixtures.decode) {
		assert.equal(morseToText(morse), text);
		assert.equal(normalizeMorse(morse), normalized);
	}
});

test("test answer scores", () => {
	for (const [expected, given, morse, score] of fixtures.score_answer) {
		assert.equal(scoreAnswer(expected, given, { morse }), score, `${expected} / ${given}`);
	}
});

test("copy scores", () => {
	for (const [expected, given, correct, total, perChar] of fixtures.score_copy) {
		const result = scoreCopy(expected, given);
		assert.deepEqual([result.correct, result.total], [correct, total], `${expected} / ${given}`);
		assert.deepEqual(result.perChar, perChar);
	}
});

test("tone and gap lengths", () => {
	for (const [wpm, effective, events] of fixtures.events) {
		const actual = morseEvents(".-   -.", { wpm, effective_wpm: effective });
		assert.deepEqual(actual.map(([isTone]) => isTone), events.map(([isTone]) => isTone));
		actual.forEach(([, seconds], i) => assert.ok(Math.abs(seconds - events[i][1]) < 1e-9));
	}
});

test("timeline segments", () => {
	for (const [morse, segments] of fixtures.timeline) {
		const actual = buildTimeline(morse).map(({ kind, start, end, letter }) => [kind, start, end, letter]);
		assert.deepEqual(actual, segments);
	}
});

test("practice characters and progress overview", () => {
	for (const { results, focus, weakest, known, accuracy, characters } of fixtures.practice) {
		const progress = new Progress(null);
		progress.record(results);
		const actual = overview(progress);
		assert.deepEqual(focusCharacters(progress.weakest(ALL_CHARACTERS, 8)), focus);
		assert.deepEqual([actual.weakest, actual.known, actual.accuracy], [weakest, known, accuracy]);
		assert.deepEqual(
			actual.characters.map(({ char, morse, status }) => [char, morse, status]),
			characters,
		);
	}
});
