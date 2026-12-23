/** Answer comparison (port of the scoring in model/test_session.py and model/training.py). */

import { comparable, splitMorse } from "./morse.js";

/** Longest run shared by a[aLow..aHigh) and b[bLow..bHigh); the earliest one wins a tie. */
function longestMatch(a, b, aLow, aHigh, bLow, bHigh) {
	let best = { a: aLow, b: bLow, size: 0 };
	let previous = new Map(); // j -> length of the run ending at a[i - 1], b[j]
	for (let i = aLow; i < aHigh; i++) {
		const current = new Map();
		for (let j = bLow; j < bHigh; j++) {
			if (a[i] !== b[j]) continue;
			const size = (previous.get(j - 1) ?? 0) + 1;
			current.set(j, size);
			if (size > best.size) best = { a: i - size + 1, b: j - size + 1, size };
		}
		previous = current;
	}
	return best;
}

/**
 * For each item of `expected`, whether it was matched in `given`.
 *
 * Aligns like Python's difflib: take the longest common run, then repeat on
 * both sides. A missing or extra item therefore costs only itself.
 */
export function matchedItems(expected, given) {
	const matched = new Array(expected.length).fill(false);
	const pending = [[0, expected.length, 0, given.length]];
	while (pending.length) {
		const [aLow, aHigh, bLow, bHigh] = pending.pop();
		const run = longestMatch(expected, given, aLow, aHigh, bLow, bHigh);
		if (run.size === 0) continue;
		matched.fill(true, run.a, run.a + run.size);
		pending.push([aLow, run.a, bLow, run.b]);
		pending.push([run.a + run.size, aHigh, run.b + run.size, bHigh]);
	}
	return matched;
}

/** Test score: 1 for an exact answer, 0.5 for at least half right, otherwise 0. */
export function scoreAnswer(expected, given, { morse }) {
	const units = (answer) => (morse ? splitMorse(answer).flat() : [...comparable(answer)]);
	const expectedUnits = units(expected);
	const givenUnits = units(given);
	if (expectedUnits.length === 0) return 0;
	const right = matchedItems(expectedUnits, givenUnits).filter(Boolean).length;
	const accuracy = right / Math.max(expectedUnits.length, givenUnits.length);
	if (accuracy === 1) return 1;
	return accuracy >= 0.5 ? 0.5 : 0;
}

/**
 * Compare copied characters, ignoring case and spaces.
 *
 * `perChar` maps each expected character to [right, wrong] counts. Extra typed
 * characters lower the accuracy but belong to no character.
 */
export function scoreCopy(expected, given) {
	const characters = (text) => [...comparable(text).replaceAll(" ", "")];
	const expectedChars = characters(expected);
	const givenChars = characters(given);
	const matched = matchedItems(expectedChars, givenChars);
	const perChar = {};
	expectedChars.forEach((char, i) => {
		perChar[char] ??= [0, 0];
		perChar[char][matched[i] ? 0 : 1] += 1;
	});
	const correct = matched.filter(Boolean).length;
	const total = expectedChars.length + Math.max(0, givenChars.length - correct);
	return { correct, total, accuracy: total ? correct / total : 0, perChar };
}
