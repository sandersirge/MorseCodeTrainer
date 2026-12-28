/**
 * Saved progress: per-character results, Koch level, practice days and audio settings.
 *
 * Kept in the browser's localStorage in the same JSON layout as the desktop
 * app's progress.json. Every field is checked when loading, so damaged data
 * falls back to defaults instead of breaking the page.
 */

import { AUDIO_DEFAULTS, AUDIO_LIMITS, KOCH_ORDER } from "./data.js";
import { comparable } from "./morse.js";

const STORAGE_KEY = "morsetrainer.progress";
export const MIN_KOCH_LEVEL = 2;
// Characters never practised count as fairly weak so they still come up.
const UNSEEN_WEAKNESS = 0.5;
// A result counts fully only after this many attempts, so one lucky answer doesn't hide a character.
const CONFIDENT_ATTEMPTS = 5;

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const isObject = (value) => typeof value === "object" && value !== null;
const count = (value) => (Number.isInteger(value) && value > 0 ? value : 0);

/** Valid audio settings; the overall speed never exceeds the character speed. */
export function cleanAudioSettings(raw) {
	const number = (key) => (Number.isFinite(raw?.[key]) ? raw[key] : AUDIO_DEFAULTS[key]);
	const { minWpm, maxWpm, minHz, maxHz } = AUDIO_LIMITS;
	const wpm = Math.round(clamp(number("wpm"), minWpm, maxWpm));
	return {
		volume: clamp(number("volume"), 0, 1),
		wpm,
		effective_wpm: Math.round(clamp(number("effective_wpm"), minWpm, wpm)),
		frequency_hz: clamp(number("frequency_hz"), minHz, maxHz),
	};
}

/** Local calendar day as "2026-12-23", `offset` days away. */
function dayKey(date, offset = 0) {
	const day = new Date(date.getFullYear(), date.getMonth(), date.getDate() + offset);
	const pad = (number) => String(number).padStart(2, "0");
	return `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`;
}

export class Progress {
	/** `storage` is anything with getItem/setItem; null keeps progress in memory only. */
	constructor(storage) {
		this.storage = storage;
		const data = this.#load();
		this.chars = new Map();
		for (const [char, stats] of Object.entries(isObject(data.characters) ? data.characters : {})) {
			this.chars.set(char, { correct: count(stats?.correct), wrong: count(stats?.wrong) });
		}
		this.kochLevel = Number.isInteger(data.koch_level)
			? clamp(data.koch_level, MIN_KOCH_LEVEL, KOCH_ORDER.length)
			: MIN_KOCH_LEVEL;
		const lastDay = data.practice?.last_day;
		this.practice = /^\d{4}-\d\d-\d\d$/.test(lastDay)
			? { last_day: lastDay, streak: count(data.practice.streak) }
			: { last_day: null, streak: 0 };
		this.audio = cleanAudioSettings(data.audio);
	}

	/** Add [right, wrong] counts per character, as returned by `scoreCopy`. */
	record(perChar) {
		for (const [char, [right, wrong]] of Object.entries(perChar)) {
			const stats = this.stats(char);
			this.chars.set(comparable(char), {
				correct: stats.correct + right,
				wrong: stats.wrong + wrong,
			});
		}
		this.#save();
	}

	stats(char) {
		return this.chars.get(comparable(char)) ?? { correct: 0, wrong: 0 };
	}

	/** 0 = always right, 1 = always wrong. */
	weakness(char) {
		const { correct, wrong } = this.stats(char);
		const attempts = correct + wrong;
		if (attempts === 0) return UNSEEN_WEAKNESS;
		const confidence = Math.min(1, attempts / CONFIDENT_ATTEMPTS);
		return confidence * (wrong / attempts) + (1 - confidence) * UNSEEN_WEAKNESS;
	}

	/** The `limit` weakest of `chars` that have been practised, the worst first. */
	weakest(chars, limit) {
		return chars
			.filter((char) => this.chars.has(comparable(char)))
			.sort((a, b) => this.weakness(b) - this.weakness(a))
			.slice(0, limit);
	}

	practisedOn(day) {
		return this.practice.last_day === dayKey(day);
	}

	/** Days in a row; still counts until the end of the day after the last practice. */
	practiceStreak(today) {
		const { last_day: lastDay, streak } = this.practice;
		return [dayKey(today), dayKey(today, -1)].includes(lastDay) ? streak : 0;
	}

	addPracticeDay(today) {
		if (this.practisedOn(today)) return;
		this.practice = { last_day: dayKey(today), streak: this.practiceStreak(today) + 1 };
		this.#save();
	}

	setKochLevel(level) {
		this.kochLevel = clamp(level, MIN_KOCH_LEVEL, KOCH_ORDER.length);
		this.#save();
	}

	/** Whether there is anything for `reset` to delete. */
	get hasProgress() {
		return this.chars.size > 0 || this.kochLevel > MIN_KOCH_LEVEL || this.practice.last_day !== null;
	}

	/** Delete results, Koch level and practice days; the audio settings stay. */
	reset() {
		this.chars.clear();
		this.kochLevel = MIN_KOCH_LEVEL;
		this.practice = { last_day: null, streak: 0 };
		this.#save();
	}

	updateAudio(changes) {
		this.audio = cleanAudioSettings({ ...this.audio, ...changes });
		this.#save();
	}

	#load() {
		try {
			const data = JSON.parse(this.storage?.getItem(STORAGE_KEY) ?? "{}");
			return isObject(data) ? data : {};
		} catch {
			return {};
		}
	}

	#save() {
		const data = {
			version: 1,
			koch_level: this.kochLevel,
			characters: Object.fromEntries(this.chars),
			practice: this.practice,
			audio: this.audio,
		};
		try {
			this.storage?.setItem(STORAGE_KEY, JSON.stringify(data));
		} catch (error) {
			console.warn("Could not save progress", error); // private mode or storage full
		}
	}
}
