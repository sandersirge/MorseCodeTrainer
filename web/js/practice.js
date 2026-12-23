/** Daily practice and progress overview (port of model/practice.py and its presenter). */

import { KOCH_ORDER, LETTERS, NUMBERS, PRACTICE, SYMBOLS } from "./data.js";
import { comparable, normalizeMorse, textToMorse } from "./morse.js";
import { pick, weightedPick } from "./training.js";

export const ALL_CHARACTERS = [
	...new Set([...LETTERS, ...NUMBERS, ...SYMBOLS].map(([char]) => char.toUpperCase())),
];
const WEAKEST_SHOWN = 5;
const KINDS = ["read", "listen", "write"];

/** "new" (never practised), "learning" or "known". */
export function characterStatus(attempts, weakness) {
	if (attempts === 0) return "new";
	return weakness < PRACTICE.knownWeakness ? "known" : "learning";
}

/** What to practise: the weakest practised characters, plus new ones for beginners. */
export function focusCharacters(weakest) {
	const chosen = weakest.slice(0, PRACTICE.focusCount);
	const fresh = KOCH_ORDER.filter((char) => !chosen.includes(char));
	return [...chosen, ...fresh.slice(0, Math.max(0, PRACTICE.minFocusCount - chosen.length))];
}

/** Everything the home card and the progress page show. */
export function overview(progress, today = new Date()) {
	const characters = ALL_CHARACTERS.map((char) => {
		const { correct, wrong } = progress.stats(char);
		const status = characterStatus(correct + wrong, progress.weakness(char));
		return { char, morse: textToMorse(char), correct, wrong, status };
	});
	const total = (key) => characters.reduce((sum, item) => sum + item[key], 0);
	const attempts = total("correct") + total("wrong");
	const learning = characters.filter(({ status }) => status === "learning").map(({ char }) => char);
	return {
		characters,
		weakest: progress.weakest(learning, WEAKEST_SHOWN),
		known: characters.filter(({ status }) => status === "known").length,
		accuracy: attempts ? total("correct") / attempts : null,
		streak: progress.practiceStreak(today),
		doneToday: progress.practisedOn(today),
	};
}

/**
 * Asks short questions until the practice time is used up. Times are in seconds.
 *
 * A question's `kind` is "read" (Morse is shown), "listen" (it is played) or
 * "write" (the character is shown).
 */
export class PracticeSession {
	#spent = 0;
	#askedAt = 0;

	constructor(progress, { withSound = true, random = Math.random } = {}) {
		this.progress = progress;
		this.random = random;
		this.chars = focusCharacters(progress.weakest(ALL_CHARACTERS, PRACTICE.focusCount));
		this.kinds = KINDS.filter((kind) => withSound || kind !== "listen");
		this.question = null;
		this.result = null; // of the current question
		this.answered = 0;
		this.correct = 0;
		this.missed = [];
		this.completed = false;
	}

	remaining(now) {
		// Longer pauses don't use up practice time, so walking away can't finish a session.
		const current = this.question ? Math.min(now - this.#askedAt, PRACTICE.maxQuestionSeconds) : 0;
		return Math.max(0, PRACTICE.sessionSeconds - this.#spent - current);
	}

	/** The next question, or null when the time is up. Never the same character twice. */
	ask(now, today = new Date()) {
		const remaining = this.remaining(now);
		this.#spent = PRACTICE.sessionSeconds - remaining;
		const previous = this.question?.char;
		this.question = null;
		this.result = null;
		if (remaining <= 0) {
			if (!this.completed) this.progress.addPracticeDay(today);
			this.completed = true;
			return null;
		}
		const chars = this.chars.filter((char) => char !== previous);
		const weights = chars.map((char) => 0.1 + this.progress.weakness(char));
		const char = weightedPick(chars, weights, this.random);
		this.question = { kind: pick(this.kinds, this.random), char, morse: textToMorse(char) };
		this.#askedAt = now;
		return this.question;
	}

	/** Mark and save the answer; an empty one means "don't know". Each question counts once. */
	answer(given) {
		if (!this.question || this.result !== null) return;
		const { kind, char, morse } = this.question;
		this.result =
			kind === "write" ? normalizeMorse(given) === morse : comparable(given) === comparable(char);
		this.answered += 1;
		if (this.result) this.correct += 1;
		else if (!this.missed.includes(char)) this.missed.push(char);
		this.progress.record({ [char]: this.result ? [1, 0] : [0, 1] });
	}
}
