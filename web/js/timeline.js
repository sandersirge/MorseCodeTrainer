/** Morse as a row of segments measured in time units (port of model/timeline.py). */

import { TIMELINE_UNITS } from "./data.js";
import { splitMorse } from "./morse.js";

/**
 * Signals and silences in order, with standard 1 / 3 / 7 spacing. `letter` counts
 * letters from 0 and is null between them.
 */
export function buildTimeline(morse) {
	const segments = [];
	const add = (kind, letter = null) => {
		const start = segments.at(-1)?.end ?? 0;
		segments.push({ kind, start, end: start + TIMELINE_UNITS[kind], letter });
	};
	let letterIndex = 0;
	splitMorse(morse).forEach((letters, wordIndex) => {
		if (wordIndex) add("word_gap");
		letters.forEach((letter, position) => {
			if (position) add("letter_gap");
			[...letter].forEach((signal, signalIndex) => {
				if (signalIndex) add("gap", letterIndex);
				add(signal === "." ? "dot" : "dash", letterIndex);
			});
			letterIndex += 1;
		});
	});
	return segments;
}
