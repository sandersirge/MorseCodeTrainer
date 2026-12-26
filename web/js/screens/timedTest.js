/** Timed test: start, questions, results and a review of every answer. */

import { TEST_ITEMS } from "../data.js";
import { t } from "../strings.js";
import { TestSession, gradeFor } from "../testSession.js";
import { answerField, button, feedbackLine, h, page, progressBar, promptNode } from "../ui.js";

const secondsSince = (start) => (performance.now() - start) / 1000;

function formatClock(seconds) {
	const parts = [seconds / 3600, (seconds / 60) % 60, seconds % 60];
	return parts.map((part) => String(Math.floor(part)).padStart(2, "0")).join(":");
}

export function timedTest({ show }) {
	let timer = null;
	const stopTimer = () => clearInterval(timer);

	/** A page with one message (text key or element) and a row of buttons. */
	function showChoice(title, back, message, ...buttons) {
		show(
			page({
				title: t(title),
				back,
				narrow: true,
				body: [
					typeof message === "string"
						? h("p", { class: "panel center lines" }, t(message))
						: message,
					h("div", { class: "row" }, ...buttons),
				],
			}),
		);
	}

	function showMenu() {
		stopTimer();
		const facts = [
			[TEST_ITEMS.length, "test.fact_count"],
			["A ⇄ ·—", "test.fact_directions"],
			["00:00", "test.fact_time"],
			["A–F", "test.fact_grade"],
		].map(([value, label]) =>
			h("p", { class: "panel" }, h("strong", {}, String(value)), h("span", { class: "muted" }, t(label))),
		);
		showChoice(
			"test.testi_ennast",
			[t("common.tagasi_avalehele"), "#/"],
			h(
				"div",
				{ class: "stack center" },
				h("div", { class: "facts" }, ...facts),
				h("p", { class: "muted" }, t("test.oled_joudnud_testreziimi_juurde")),
			),
			button(t("test.alusta"), showConfirmation, "primary"),
		);
	}

	function showConfirmation() {
		showChoice(
			"test.kas_oled_valmis",
			[t("common.tagasi"), showMenu],
			"test.testi_alustades_kaivitub_taimer",
			button(t("test.ei_soovi_kordamist"), showMenu, "secondary"),
			button(t("test.jah_alusta_testi"), runTest, "primary"),
		);
	}

	function runTest() {
		const session = new TestSession();
		const startedAt = performance.now();
		let questionStartedAt = startedAt;

		const { bar, label, update } = progressBar();
		const counter = h("span");
		const clock = h("span", { class: "clock", role: "timer" }, formatClock(0));
		const prompt = h("div", { class: "panel prompt" });
		const entry = answerField(t("test.sisesta_vastus_siia"), () => move(1));
		const previous = button(t("common.liigu_tagasi"), () => move(-1));
		const next = button("", () => move(1), "primary");

		function render() {
			questionStartedAt = performance.now();
			prompt.replaceChildren(promptNode(session.current.prompt));
			entry.value = session.current.given;
			update(session.progress);
			counter.textContent = t("common.question_counter", {
				number: session.index + 1,
				total: session.questions.length,
			});
			previous.disabled = session.index === 0;
			next.textContent = session.isLast ? t("test.lopeta_test") : t("common.liigu_edasi");
		}

		function move(step) {
			session.record(entry.value, secondsSince(questionStartedAt));
			if (step > 0 && session.isLast) {
				stopTimer();
				showResults(session.summary());
				return;
			}
			session.index += step;
			render();
			entry.focus();
		}

		timer = setInterval(() => {
			clock.textContent = formatClock(secondsSince(startedAt));
		}, 250);
		render();
		show(
			page({
				title: t("test.testi_ennast"),
				body: [
					h("div", { class: "stack" }, bar, h("div", { class: "test-status" }, label, counter, clock)),
					prompt,
					entry,
				],
				footer: [button(t("test.katkesta_test"), showMenu, "danger"), previous, next],
			}),
			entry,
		);
	}

	function showResults(summary) {
		const { grade, feedback } = gradeFor(summary.percentage);
		const score = { points: summary.points, max_points: summary.responses.length };
		show(
			page({
				title: t("test.tulemused"),
				narrow: true,
				body: [
					h(
						"div",
						{ class: "panel stack center" },
						h("p", { class: "grade" }, t(grade, { percentage: summary.percentage })),
						h("p", {}, t("grade.score", score)),
						h("p", { class: "muted lines" }, t(feedback)),
						h("p", { class: "muted small" }, t("test.word_speed", { speed: summary.wordSpeed })),
						h(
							"p",
							{ class: "muted small" },
							t("test.sentence_speed", { speed: summary.sentenceSpeed }),
						),
					),
				],
				footer: [
					button(t("test.tagasi_menuusse"), showMenu),
					h("span"),
					button(t("test.vaata_vastuseid"), () => showReview(summary), "primary"),
				],
			}),
		);
	}

	function showReview(summary) {
		const { responses } = summary;
		let index = 0;
		const counter = h("p", { class: "center" });
		const prompt = h("div", { class: "panel prompt" });
		const given = h("p", { class: "feedback muted" });
		const verdict = feedbackLine();
		verdict.node.classList.add("lines");
		const time = h("p", { class: "center muted small" });
		const previous = button(t("common.liigu_tagasi"), () => move(-1));
		const next = button("", () => move(1), "primary");

		function render() {
			const { prompt: question, given: answer, expected, score, seconds } = responses[index];
			const key = { 0: "review.wrong", 0.5: "review.partial", 1: "review.correct" }[score];
			counter.textContent = t("common.question_counter", {
				number: index + 1,
				total: responses.length,
			});
			prompt.replaceChildren(promptNode(question));
			given.textContent = t("review.your_answer", { answer: answer || "—" });
			verdict.show(t(key, { points: score, expected }), { 0: false, 0.5: null, 1: true }[score]);
			time.textContent = t("review.time_spent", { seconds: seconds.toFixed(1) });
			previous.disabled = index === 0;
			next.textContent =
				index === responses.length - 1 ? t("review.lopeta_labivaatus") : t("common.liigu_edasi");
		}

		function move(step) {
			if (index + step === responses.length) {
				showResults(summary);
				return;
			}
			index += step;
			render();
		}

		render();
		show(
			page({
				title: t("review.labivaatus"),
				back: [t("test.tulemused"), () => showResults(summary)],
				body: [counter, prompt, given, verdict.node, time],
				footer: [previous, h("span"), next],
			}),
		);
	}

	showMenu();
	return stopTimer;
}
