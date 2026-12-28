import assert from "node:assert/strict";
import test from "node:test";

import { renderWav } from "../js/audio.js";
import { STRINGS, WORDS } from "../js/data.js";
import { KeyerDecoder } from "../js/keyer.js";
import { MorseError, comparable, morseToText, textToMorse } from "../js/morse.js";
import { PracticeSession } from "../js/practice.js";
import { Progress } from "../js/progress.js";
import { t } from "../js/strings.js";
import { TestSession, gradeFor } from "../js/testSession.js";
import { KochLesson, TranslationDrill, wordDrill } from "../js/training.js";

const UNIT = 60; // ms, 20 WPM

function memoryStorage(initial = null) {
	let value = initial;
	return { getItem: () => value, setItem: (_key, text) => (value = text) };
}

/** Key a Morse string with ideal timing; returns the decoder just after the last release. */
function send(morse) {
	const decoder = new KeyerDecoder(UNIT);
	let now = 0;
	for (const [i, word] of morse.split("   ").entries()) {
		if (i) now += 4 * UNIT; // on top of the 3 after the previous letter
		for (const letter of word.split(" ")) {
			for (const symbol of letter) {
				decoder.keyDown(now);
				now += symbol === "." ? UNIT : 3 * UNIT;
				decoder.keyUp(now);
				now += UNIT;
			}
			now += 2 * UNIT;
		}
	}
	return decoder;
}

test("text placeholders", () => {
	assert.equal(t("common.progress", { percent: 42 }), "42.0% läbitud");
	assert.equal(t("common.question_counter", { number: 2, total: 20 }), "Küsimus 2/20");
	assert.throws(() => t("common.progress"));
	assert.throws(() => t("no.such.key"));
	assert.ok(Object.keys(STRINGS).length > 100);
});

test("unknown input is reported", () => {
	assert.throws(() => textToMorse("a€"), MorseError);
	assert.throws(() => morseToText("......."), MorseError);
});

test("every drill word can be keyed correctly, including those with õ", () => {
	for (const word of WORDS) {
		const decoder = send(textToMorse(word));
		decoder.finishLetter();
		assert.ok(decoder.matches(word), word);
	}
});

test("keyer: words, unknown codes, speed and the unfinished letter", () => {
	const decoder = send(".-   -...");
	assert.equal(decoder.morse, ".-   -...");
	assert.equal(decoder.text, "A");
	decoder.finishLetter();
	assert.equal(decoder.text, "A B");
	assert.equal(decoder.wpm, 20);
	const unknown = send(".......");
	unknown.finishLetter();
	assert.equal(unknown.text, "?");
});

test("õ and ö count as the same answer", () => {
	assert.equal(comparable(" sõna  Õ"), "SÖNA Ö");
	const progress = new Progress(null);
	const drill = new TranslationDrill(["sõna"], "morse_to_text", progress);
	assert.ok(drill.check("söna"));
	assert.equal(progress.stats("õ").correct, 1);
	assert.equal(progress.stats("ö").correct, 1);
});

test("translation drill accepts any spacing and scores only the first try", () => {
	const progress = new Progress(null);
	const drill = new TranslationDrill(["ei ei"], "text_to_morse", progress);
	assert.equal(drill.check("  "), false);
	assert.equal(drill.check(". ..  . ......."), false);
	assert.equal(drill.check(". .. / . .."), true);
	assert.deepEqual(progress.stats("E"), { correct: 2, wrong: 0 });
	assert.deepEqual(progress.stats("I"), { correct: 1, wrong: 1 });
});

test("a Koch exercise unlocks at most one level", () => {
	const progress = new Progress(null);
	const lesson = new KochLesson(progress);
	lesson.start();
	assert.match(lesson.exercise, /^([KM]{5} ){4}[KM]{5}$/);
	lesson.check(lesson.exercise.toLowerCase());
	assert.ok(lesson.result.leveledUp);
	lesson.check(lesson.exercise);
	assert.equal(progress.kochLevel, 3);
	lesson.changeLevel(-9);
	assert.equal(progress.kochLevel, 2);
	lesson.changeLevel(999);
	assert.equal(lesson.characters.length, 46);
});

test("a failed Koch exercise keeps the level", () => {
	const progress = new Progress(null);
	const lesson = new KochLesson(progress);
	lesson.start();
	lesson.check("");
	assert.equal(lesson.result.passed, false);
	assert.equal(progress.kochLevel, 2);
});

test("word drill favours weak characters", () => {
	const drill = wordDrill((char) => (char === "š" ? 1 : 0), { count: 300 });
	assert.equal(drill.length, 300);
	const words = drill.join(" ").split(" ");
	const share = words.filter((word) => word.includes("š")).length / words.length;
	assert.ok(share > 0.05, `share was ${share}`); // about 1 % without weighting, 12 % with it
});

test("test session: time adds up and answers are kept", () => {
	const items = [
		{ text: "ei", direction: "text_to_morse", category: "word" },
		{ text: "ta on", direction: "morse_to_text", category: "sentence" },
	];
	const session = new TestSession(items, () => 0.5);
	const first = session.current;
	session.record("", 20);
	session.index = 1;
	session.record(session.current.expected, 5);
	session.index = 0;
	session.record(first.expected, 10);
	const summary = session.summary();
	assert.equal(first.seconds, 30);
	assert.equal(summary.points, 2);
	assert.equal(summary.percentage, 100);
	assert.equal(session.progress, 1);
});

test("grade limits", () => {
	const letters = [0, 50, 50.1, 60, 70, 80, 90, 90.1, 100].map((p) => gradeFor(p).grade.at(-1));
	assert.equal(letters.join(""), "ffeedcbaa");
});

test("progress survives a reload", () => {
	const storage = memoryStorage();
	const progress = new Progress(storage);
	progress.record({ K: [3, 1] });
	progress.setKochLevel(7);
	progress.updateAudio({ wpm: 10 });
	const reloaded = new Progress(storage);
	assert.deepEqual(reloaded.stats("k"), { correct: 3, wrong: 1 });
	assert.equal(reloaded.kochLevel, 7);
	assert.equal(reloaded.audio.effective_wpm, 10); // never above the character speed
});

test("reset deletes the progress but keeps the audio settings", () => {
	const storage = memoryStorage();
	const progress = new Progress(storage);
	assert.equal(progress.hasProgress, false);
	progress.record({ K: [3, 1] });
	progress.setKochLevel(7);
	progress.addPracticeDay(new Date());
	progress.updateAudio({ wpm: 10 });
	assert.equal(progress.hasProgress, true);
	progress.reset();
	const reloaded = new Progress(storage);
	assert.equal(reloaded.hasProgress, false);
	assert.equal(reloaded.kochLevel, 2);
	assert.equal(reloaded.audio.wpm, 10);
});

test("damaged saved data falls back to defaults", () => {
	const damaged = ["{", "[]", "null", '{"koch_level":null}', '{"koch_level":"x","audio":[1]}'];
	damaged.push('{"characters":{"A":3,"B":null,"C":{"correct":-1}}}', '{"characters":7}');
	for (const text of damaged) {
		const progress = new Progress(memoryStorage(text));
		assert.equal(progress.kochLevel, 2, text);
		assert.equal(progress.audio.wpm, 20, text);
		assert.equal(progress.weakness("A"), 0.5, text);
	}
});

test("WAV header matches its contents", () => {
	const settings = { volume: 0.5, wpm: 20, effective_wpm: 20, frequency_hz: 600 };
	const view = new DataView(renderWav(".-", settings));
	assert.equal(view.getUint32(40, true), view.byteLength - 44);
	assert.equal((view.byteLength - 44) / 2, Math.round(0.3 * 44100)); // 1 + 1 + 3 units of 60 ms
	let peak = 0;
	for (let i = 44; i < view.byteLength; i += 2) peak = Math.max(peak, view.getInt16(i, true));
	assert.ok(peak > 16000 && peak <= 16384);
});

test("practice: answers are saved once and characters don't repeat", () => {
	const progress = new Progress(null);
	const session = new PracticeSession(progress, { withSound: false });
	let previous = null;
	for (let i = 0; i < 50; i++) {
		const { kind, char, morse } = session.ask(0);
		assert.notEqual(kind, "listen");
		assert.notEqual(char, previous);
		previous = char;
		session.answer(kind === "write" ? morse : char.toLowerCase());
		session.answer("wrong again");
		assert.equal(session.result, true);
	}
	const first = session.ask(0).char;
	const before = progress.stats(first).wrong;
	session.answer("");
	assert.equal(progress.stats(first).wrong, before + 1);
	assert.deepEqual([session.answered, session.correct, session.missed], [51, 50, [first]]);
});

test("practice: only active time counts, and a full session counts the day", () => {
	const progress = new Progress(memoryStorage());
	const session = new PracticeSession(progress);
	const today = new Date(2026, 11, 23);
	let now = 0;
	session.ask(now);
	assert.equal(session.remaining(5), 295);
	assert.equal(session.remaining(9999), 280); // a long pause costs 20 seconds
	while (session.ask((now += 1000), today));
	assert.equal(now, 15000);
	assert.ok(session.completed);
	assert.equal(progress.practiceStreak(today), 1);
});

test("practice streak grows daily and survives a reload and a damaged file", () => {
	const storage = memoryStorage();
	const progress = new Progress(storage);
	const day = (number) => new Date(2026, 11, number);
	for (const number of [30, 30, 31, 32]) progress.addPracticeDay(day(number)); // 32 = 1 January
	const reloaded = new Progress(storage);
	assert.equal(reloaded.practiceStreak(day(32)), 3);
	assert.equal(reloaded.practiceStreak(day(33)), 3); // not practised yet today
	assert.equal(reloaded.practiceStreak(day(34)), 0);
	assert.ok(reloaded.practisedOn(day(32)));
	const damaged = new Progress(memoryStorage('{"practice": {"last_day": 5, "streak": 9}}'));
	assert.deepEqual(damaged.practice, { last_day: null, streak: 0 });
});
