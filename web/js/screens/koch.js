/** Koch listening lessons: hear groups, type them, unlock the next character. */

import { KOCH_ORDER } from "../data.js";
import { textToMorse } from "../morse.js";
import { t } from "../strings.js";
import { KochLesson } from "../training.js";
import { answerField, button, feedbackLine, h, morseNode, page } from "../ui.js";

export function koch({ show, progress, audio }) {
	const lesson = new KochLesson(progress);

	const level = h("p");
	const characters = h("p", { class: "characters" });
	const newest = h("p", { class: "row muted" });
	const feedback = feedbackLine();
	const correctAnswer = h("p", { class: "feedback copy" });
	const entry = answerField(t("koch.entry_placeholder"), check);
	const playAgain = button(t("koch.play_again"), playExercise);
	const listenNew = button(t("koch.listen_new"), () =>
		audio.play(textToMorse(Array(3).fill(lesson.newestChar).join(" "))),
	);
	const checkButton = button(t("koch.check"), check, "primary large");
	const levelDown = button(t("koch.level_down"), () => changeLevel(-1), "ghost");
	const levelUp = button(t("koch.level_up"), () => changeLevel(1), "ghost");

	function render() {
		const { newestChar, result, exercise } = lesson;
		level.textContent = t("koch.level", {
			level: progress.kochLevel,
			max_level: KOCH_ORDER.length,
		});
		characters.textContent = lesson.characters.join(" ");
		newest.replaceChildren(
			t("koch.new_char", { char: newestChar, morse: "" }).trim(),
			morseNode(textToMorse(newestChar)),
		);
		levelUp.disabled = progress.kochLevel === KOCH_ORDER.length;
		listenNew.disabled = !audio.available;
		playAgain.disabled = !exercise || !audio.available;
		checkButton.disabled = !exercise || result !== null;
		correctAnswer.textContent = result ? t("koch.correct_answer", { text: exercise }) : "";
		if (result) {
			feedback.show(resultText(result), result.passed);
		} else {
			feedback.show(audio.available ? t("koch.start_hint") : t("koch.no_audio"));
		}
	}

	function resultText({ accuracy, passed, leveledUp }) {
		const percent = Math.round(accuracy * 100);
		if (leveledUp) return t("koch.passed_level_up", { percent, char: lesson.newestChar });
		return t(passed ? "koch.passed_all" : "koch.not_passed", { percent });
	}

	function playExercise() {
		audio.play(textToMorse(lesson.exercise));
		entry.focus();
	}

	function startExercise() {
		lesson.start();
		entry.value = "";
		render();
		playExercise();
	}

	function check() {
		if (checkButton.disabled) return;
		audio.stop();
		lesson.check(entry.value);
		render();
	}

	function changeLevel(delta) {
		audio.stop();
		lesson.changeLevel(delta);
		entry.value = "";
		render();
	}

	render();
	show(
		page({
			title: t("koch.title"),
			subtitle: t("koch.intro"),
			back: [t("common.tagasi"), "#/ope"],
			body: [
				h(
					"div",
					{ class: "panel level" },
					levelDown,
					h("div", { class: "stack" }, level, characters, newest),
					levelUp,
				),
				h("div", { class: "row" }, listenNew, playAgain),
				entry,
				h("div", {}, feedback.node, correctAnswer),
			],
			footer: [button(t("koch.new_exercise"), startExercise), checkButton, h("span")],
		}),
	);
}
