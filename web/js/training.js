/** Exercise generation and session rules (port of model/training.py and the presenters). */

import { KOCH_ORDER, KOCH_PASS_ACCURACY, WORDS } from "./data.js";
import { comparable, decodeLetter, normalizeMorse, splitMorse, textToMorse } from "./morse.js";
import { scoreCopy } from "./scoring.js";

export const pick = (items, random = Math.random) => items[Math.floor(random() * items.length)];

/** Random order in which heavier items tend to come first (Efraimidis-Spirakis shuffle). */
export function weightedOrder(items, weight, random = Math.random) {
	return items
		.map((item) => ({ item, key: random() ** (1 / Math.max(weight(item), 1e-6)) }))
		.sort((a, b) => b.key - a.key)
		.map(({ item }) => item);
}

/** One random item; heavier ones are more likely. */
export function weightedPick(items, weights, random) {
	let rest = random() * weights.reduce((sum, weight) => sum + weight, 0);
	const index = weights.findIndex((weight) => (rest -= weight) < 0);
	return items[index === -1 ? items.length - 1 : index];
}

/** `count` phrases of one to three words, favouring words with a weak character. */
export function wordDrill(weakness, { count = 10, maxWords = 3, random = Math.random } = {}) {
	const weights = WORDS.map((word) => 0.1 + Math.max(...[...word].map(weakness)));
	return Array.from({ length: count }, () => {
		const size = 1 + Math.floor(random() * maxWords);
		return Array.from({ length: size }, () => weightedPick(WORDS, weights, random)).join(" ");
	});
}

/** Koch listening lessons: the level is the number of unlocked characters. */
export class KochLesson {
	constructor(progress, random = Math.random) {
		this.progress = progress;
		this.random = random;
		this.clear();
	}

	get characters() {
		return KOCH_ORDER.slice(0, this.progress.kochLevel);
	}

	get newestChar() {
		return this.characters.at(-1);
	}

	clear() {
		this.exercise = "";
		this.result = null;
	}

	/** Five groups of five; the newest character fills about a third for extra practice. */
	start() {
		const nextChar = () =>
			this.random() < 1 / 3 ? this.newestChar : pick(this.characters, this.random);
		const group = () => Array.from({ length: 5 }, nextChar).join("");
		this.exercise = Array.from({ length: 5 }, group).join(" ");
		this.result = null;
	}

	/** Score the copy. Each exercise counts once, because the answer is shown afterwards. */
	check(given) {
		if (!this.exercise || this.result) return;
		const score = scoreCopy(this.exercise, given);
		const passed = score.accuracy >= KOCH_PASS_ACCURACY;
		const leveledUp = passed && this.progress.kochLevel < KOCH_ORDER.length;
		this.progress.record(score.perChar);
		if (leveledUp) this.progress.setKochLevel(this.progress.kochLevel + 1);
		this.result = { ...score, passed, leveledUp };
	}

	changeLevel(delta) {
		this.progress.setKochLevel(this.progress.kochLevel + delta);
		this.clear();
	}
}

/** Decode what can be decoded; an unknown code becomes "?", so only that letter counts as wrong. */
const decodeLeniently = (morse) =>
	splitMorse(morse)
		.flat()
		.map((code) => decodeLetter(code) ?? "?")
		.join("");

/** One run through a list of texts in one direction. */
export class TranslationDrill {
	constructor(texts, direction, progress) {
		this.items = texts.map((text) => ({ text, morse: textToMorse(text) }));
		this.direction = direction;
		this.progress = progress;
		this.index = 0;
		this.scored = new Set();
	}

	get toMorse() {
		return this.direction === "text_to_morse";
	}

	get prompt() {
		const { text, morse } = this.items[this.index];
		return this.toMorse ? text : morse;
	}

	get answer() {
		const { text, morse } = this.items[this.index];
		return this.toMorse ? morse : text;
	}

	/** Whether `given` is right. Only the first try per item goes into the statistics. */
	check(given) {
		if (!given.trim()) return false;
		const { text, morse } = this.items[this.index];
		if (!this.scored.has(this.index)) {
			this.scored.add(this.index);
			this.progress.record(this.#perChar(text, given));
		}
		return this.toMorse
			? normalizeMorse(given) === normalizeMorse(morse)
			: comparable(given) === comparable(text);
	}

	#perChar(text, given) {
		return scoreCopy(text, this.toMorse ? decodeLeniently(given) : given).perChar;
	}
}
