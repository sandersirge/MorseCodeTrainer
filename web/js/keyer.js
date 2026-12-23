/** Decodes Morse sent with a straight key (port of model/keyer.py). */

import { comparable, decodeLetter } from "./morse.js";

// Boundaries in dot lengths, halfway between the ideal values (dot 1 / dash 3,
// gaps 1 / 3 / 7), because human keying is uneven.
const DASH_FROM = 2;
const LETTER_GAP_FROM = 2;
const WORD_GAP_FROM = 5;
const MIN_DOTS_FOR_SPEED = 3;

/** Feed it key presses with timestamps in milliseconds; read back Morse and text. */
export class KeyerDecoder {
	/** `unit` is the length of one dot in milliseconds. */
	constructor(unit) {
		this.unit = unit;
		this.clear();
	}

	clear() {
		this.words = [[]];
		this.letter = "";
		this.downAt = null;
		this.upAt = null;
		this.dots = [];
	}

	get isDown() {
		return this.downAt !== null;
	}

	keyDown(now) {
		if (this.isDown) return;
		if (this.upAt !== null) {
			this.tick(now);
			const wordEnded = now - this.upAt >= WORD_GAP_FROM * this.unit;
			if (wordEnded && this.words.at(-1).length) this.words.push([]);
		}
		this.downAt = now;
	}

	keyUp(now) {
		if (!this.isDown) return;
		const held = now - this.downAt;
		const isDot = held < DASH_FROM * this.unit;
		if (isDot) this.dots.push(held);
		this.letter += isDot ? "." : "-";
		this.downAt = null;
		this.upAt = now;
	}

	/** Call regularly: ends the current letter once the key has been up long enough. */
	tick(now) {
		if (!this.isDown && this.letter && now - this.upAt >= LETTER_GAP_FROM * this.unit) {
			this.finishLetter();
		}
	}

	finishLetter() {
		if (this.isDown || !this.letter) return;
		this.words.at(-1).push(this.letter);
		this.letter = "";
	}

	/** Everything sent so far, including the unfinished letter. */
	get morse() {
		const words = this.words.map((letters) => letters.join(" "));
		if (this.letter) words.push([words.pop(), this.letter].filter(Boolean).join(" "));
		return words.filter(Boolean).join("   ");
	}

	/** Text of the finished letters; unknown codes show as "?". */
	get text() {
		return this.words
			.map((letters) => letters.map((code) => decodeLetter(code) ?? "?").join(""))
			.filter(Boolean)
			.join(" ");
	}

	/** Speed estimated from the dots, or null until there are a few. */
	get wpm() {
		if (this.dots.length < MIN_DOTS_FOR_SPEED) return null;
		const average = this.dots.reduce((sum, dot) => sum + dot, 0) / this.dots.length;
		return average > 0 ? Math.round(1200 / average) : null;
	}

	matches(target) {
		const letters = (text) => comparable(text).replaceAll(" ", "");
		return letters(this.text) === letters(target);
	}
}
