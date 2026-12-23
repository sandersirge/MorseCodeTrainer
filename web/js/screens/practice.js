/** Daily practice: one short question at a time until five minutes are used up. */

import { PRACTICE } from "../data.js";
import { textToMorse } from "../morse.js";
import { PracticeSession, overview } from "../practice.js";
import { t } from "../strings.js";
import { answerField, button, feedbackLine, h, morseNode, page, progressBar } from "../ui.js";

const TASKS = { read: "practice.read", listen: "practice.listen", write: "practice.write" };
const seconds = () => performance.now() / 1000;

export const streakText = (days) =>
	days === 1 ? t("practice.streak_one") : t("practice.streak", { days });

export function practice({ show, progress, audio }) {
	let timer = null;

	function start() {
		const session = new PracticeSession(progress, { withSound: audio.available });

		const { bar, label } = progressBar();
		const task = h("p", { class: "muted" });
		const prompt = h("p", { class: "practice-prompt" });
		const feedback = feedbackLine();
		const entry = answerField(t("practice.entry"), advance);
		const listen = button(t("koch.play_again"), play);
		const main = button("", advance, "primary");
		const skip = button(t("practice.dont_know"), () => answer(""));

		function tick() {
			const remaining = session.remaining(seconds());
			const whole = Math.ceil(remaining);
			const time = `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
			bar.value = 1 - remaining / PRACTICE.sessionSeconds;
			label.textContent = t("practice.time_left", { time });
			bar.setAttribute("aria-label", label.textContent);
		}

		function play() {
			audio.play(session.question.morse);
			entry.focus();
		}

		function ask() {
			audio.stop();
			const question = session.ask(seconds());
			if (!question) return showSummary(session);
			const { kind, char, morse } = question;
			task.textContent = t(TASKS[kind]);
			prompt.replaceChildren({ read: () => morseNode(morse), listen: () => "♪", write: () => char }[kind]());
			listen.hidden = kind !== "listen";
			main.textContent = t("keyer.check");
			skip.disabled = false;
			feedback.show("");
			entry.value = "";
			entry.focus();
			if (kind === "listen") play();
		}

		function answer(given) {
			session.answer(given);
			const { char, morse } = session.question;
			if (session.result) feedback.show(t("keyer.correct"), true);
			else {
				const parts = t("practice.wrong", { char, morse: "" }).trim();
				feedback.show(h("span", { class: "row" }, parts, morseNode(morse)), false);
			}
			main.textContent = t("common.liigu_edasi");
			skip.disabled = true;
			entry.focus();
		}

		/** Check the answer, or go on when it has been checked. */
		function advance() {
			if (session.result !== null) ask();
			else if (entry.value.trim()) answer(entry.value);
		}

		show(
			page({
				title: t("practice.title"),
				back: [t("common.tagasi"), "#/"],
				body: [
					h("div", { class: "stack center" }, bar, label),
					h("div", { class: "panel prompt" }, h("div", { class: "stack" }, task, prompt, listen)),
					entry,
					feedback.node,
				],
				footer: [
					button(t("common.lopeta_treening"), () => showSummary(session), "danger"),
					main,
					skip,
				],
			}),
			entry,
		);
		ask();
		tick();
		clearInterval(timer);
		timer = setInterval(tick, 250);
	}

	function showSummary({ answered, correct, missed, completed }) {
		clearInterval(timer);
		audio.stop();
		if (answered === 0) {
			location.hash = "#/";
			return;
		}
		show(
			page({
				title: t(completed ? "practice.done_title" : "practice.stopped_title"),
				subtitle: completed ? streakText(overview(progress).streak) : undefined,
				narrow: true,
				body: [
					h(
						"p",
						{ class: "center" },
						h("strong", { class: "score" }, `${correct}/${answered}`),
						h("span", { class: "muted" }, t("practice.right_answers")),
					),
					h("p", { class: "center" }, t(missed.length ? "practice.missed" : "practice.no_misses")),
					h(
						"div",
						{ class: "row" },
						...missed.map((char) =>
							h("span", { class: "chip" }, h("strong", {}, char), morseNode(textToMorse(char))),
						),
					),
					h(
						"div",
						{ class: "row" },
						button(t("common.tagasi_avalehele"), () => (location.hash = "#/")),
						button(t("practice.again"), start, "primary"),
					),
				],
			}),
		);
	}

	start();
	return () => clearInterval(timer);
}
