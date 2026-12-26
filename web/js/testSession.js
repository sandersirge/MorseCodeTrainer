/** Timed test (port of model/test_session.py). */

import { TEST_ITEMS } from "./data.js";
import { isMorse, textToMorse } from "./morse.js";
import { scoreAnswer } from "./scoring.js";
import { weightedOrder } from "./training.js";

/** Shuffled questions, answers that can be revisited, and a summary. */
export class TestSession {
	constructor(items = TEST_ITEMS, random = Math.random) {
		this.questions = weightedOrder(items, () => 1, random).map((item) => {
			const morse = textToMorse(item.text);
			const toMorse = item.direction === "text_to_morse";
			return {
				category: item.category,
				prompt: toMorse ? item.text : morse,
				expected: toMorse ? morse : item.text,
				given: "",
				seconds: 0,
				seen: false,
			};
		});
		this.index = 0;
	}

	get current() {
		return this.questions[this.index];
	}

	get isLast() {
		return this.index === this.questions.length - 1;
	}

	/** Share of questions already passed, 0 to 1. */
	get progress() {
		return this.questions.filter((question) => question.seen).length / this.questions.length;
	}

	/** Save the answer. Time adds up over repeated visits to the same question. */
	record(given, seconds) {
		this.current.given = given;
		this.current.seconds += seconds;
		this.current.seen = true;
	}

	summary() {
		const responses = this.questions.map((question) => ({
			...question,
			score: scoreAnswer(question.expected, question.given, { morse: isMorse(question.expected) }),
		}));
		const points = responses.reduce((sum, { score }) => sum + score, 0);
		return {
			responses,
			points,
			percentage: Math.round((points / responses.length) * 1000) / 10,
			wordSpeed: itemsPerMinute(responses, "word"),
			sentenceSpeed: itemsPerMinute(responses, "sentence"),
		};
	}
}

function itemsPerMinute(responses, category) {
	const times = responses.filter((r) => r.category === category).map((r) => r.seconds);
	const total = times.reduce((sum, seconds) => sum + seconds, 0);
	return total > 0 ? Math.round((times.length / total) * 60) : 0;
}

const GRADES = [
	[50, "grade.f", "grade.punktisumma_pole_just_koige"],
	[60, "grade.e", "grade.punktisumma_pole_just_koige"],
	[70, "grade.d", "grade.hakkab_juba_vaikselt_tulema"],
	[80, "grade.c", "grade.hakkab_juba_vaikselt_tulema"],
	[90, "grade.b", "grade.paris_hea_tundub_et"],
	[100, "grade.a", "grade.vaga_super_oled_testi"],
];

/** Text keys of the grade and its feedback; each limit belongs to the lower grade. */
export function gradeFor(percentage) {
	const [, grade, feedback] = GRADES.find(([limit]) => percentage <= limit);
	return { grade, feedback };
}
