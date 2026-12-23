/** Introduction: type a word, see its Morse rhythm drawn to scale, and hear it. */

import { TIMELINE_UNITS } from "../data.js";
import { MorseError, textToMorse } from "../morse.js";
import { t } from "../strings.js";
import { buildTimeline } from "../timeline.js";
import { answerField, button, h, page } from "../ui.js";

const EXAMPLE = "TERE EMA"; // has every kind of segment, also a gap between words
const MAX_LENGTH = 10; // longer texts get too small to read on the timeline
const DEMO_WPM = 8; // slow enough to follow by eye
const UNIT_MS = 1200 / DEMO_WPM;
const FIRST_RUN_DELAY_MS = 700;

const RULES = {
	dot: "intro.dot",
	dash: "intro.dash",
	gap: "intro.gap",
	letter_gap: "intro.letter_gap",
	word_gap: "intro.word_gap",
};
const SHORTCUTS = [
	["home.ope_cards", "hub.cards_description", "#/ope/kaardid"],
	["home.koch", "hub.koch_description", "#/ope/koch"],
	["home.translation", "hub.translation_description", "#/harjutused/tolkimine"],
	["home.keyer", "hub.keyer_description", "#/harjutused/voti"],
	["home.test", "home.caption_test", "#/test"],
	["home.sandbox", "home.caption_sandbox", "#/sandbox"],
];

export function introduction({ show, audio }) {
	let morse = "";
	let segments = [];
	let bars = []; // one element per segment
	let frame = null; // running animation
	let sounding = false;

	const timeline = h("div", { class: "timeline", "aria-hidden": "true" });
	const playhead = h("div", { class: "playhead", hidden: true });
	const message = h("p", { class: "small center", role: "status" });
	const entry = answerField(t("intro.entry"), play);
	entry.maxLength = MAX_LENGTH;
	entry.value = EXAMPLE;
	entry.addEventListener("input", () => setText(entry.value));
	const listen = button(t("intro.listen"), () => (sounding ? stop() : play()), "primary");

	const rules = Object.fromEntries(
		Object.entries(RULES).map(([kind, name]) => {
			const units = TIMELINE_UNITS[kind];
			const length = units === 1 ? t("intro.one_unit") : t("intro.units", { count: units });
			const card = h("button", { type: "button", class: "rule" }, t(name), h("strong", {}, length));
			for (const type of ["pointerenter", "focus"]) card.addEventListener(type, () => pointAt(kind));
			for (const type of ["pointerleave", "blur"]) card.addEventListener(type, () => pointAt(null));
			return [kind, card];
		}),
	);

	function pointAt(kind) {
		timeline.classList.toggle("pointing", kind !== null);
		segments.forEach((segment, i) => bars[i].classList.toggle("lit", segment.kind === kind));
		lightRule(kind);
	}

	function lightRule(kind) {
		for (const [name, card] of Object.entries(rules)) card.classList.toggle("lit", name === kind);
	}

	/** Draw the text; the last valid drawing stays while a character isn't supported. */
	function setText(text) {
		let next;
		try {
			next = textToMorse(text);
		} catch (error) {
			if (!(error instanceof MorseError)) throw error;
			message.textContent = error.message;
			message.className = "small center error";
			return;
		}
		message.textContent = t("intro.hint");
		message.className = "small center muted";
		if (next === morse) return;
		stop();
		morse = next;
		segments = buildTimeline(morse);
		listen.disabled = !morse;
		draw([...text.toUpperCase().replace(/\s/g, "")]);
	}

	function draw(letters) {
		const total = segments.at(-1)?.end ?? 1;
		const place = (element, start, end) => {
			element.style.left = `${(start / total) * 100}%`;
			element.style.width = `${((end - start) / total) * 100}%`;
			return element;
		};
		bars = segments.map(({ kind, start, end }) =>
			place(h("span", { class: `bar ${kind}`, "data-units": end - start }), start, end),
		);
		const names = letters.map((letter, index) => {
			const own = segments.filter((segment) => segment.letter === index);
			return place(h("span", { class: "letter" }, letter), own[0].start, own.at(-1).end);
		});
		// Short words don't fill the whole width: a unit is at most 1.5rem, the bar height.
		timeline.style.maxWidth = `${total * 1.5}rem`;
		timeline.style.setProperty("--total", total);
		timeline.replaceChildren(...bars, ...names, playhead);
	}

	function play() {
		if (!morse) return;
		stop();
		audio.play(morse, () => {}, { wpm: DEMO_WPM, effective_wpm: DEMO_WPM });
		sounding = true;
		listen.textContent = t("intro.stop");
		run();
	}

	/** Move the playhead over the timeline at the speed of the sound. */
	function run() {
		const total = segments.at(-1).end;
		const startedAt = performance.now();
		playhead.hidden = false;
		timeline.classList.add("playing");
		const step = (now) => {
			const units = Math.max(0, now - startedAt) / UNIT_MS;
			if (units >= total) return stop();
			playhead.style.left = `${(units / total) * 100}%`;
			segments.forEach(({ start }, i) => bars[i].classList.toggle("played", start <= units));
			lightRule(segments.find(({ end }) => units < end).kind);
			frame = requestAnimationFrame(step);
		};
		frame = requestAnimationFrame(step);
	}

	function stop() {
		cancelAnimationFrame(frame);
		frame = null;
		if (sounding) audio.stop();
		sounding = false;
		listen.textContent = t("intro.listen");
		playhead.hidden = true;
		timeline.classList.remove("playing");
		for (const bar of bars) bar.classList.remove("played");
		lightRule(null);
	}

	setText(EXAMPLE);
	show(
		page({
			title: t("home.tutvustus"),
			subtitle: t("intro.subtitle"),
			back: [t("common.tagasi_avalehele"), "#/"],
			body: [
				h(
					"section",
					{ class: "panel stack" },
					h("div", { class: "row intro-controls" }, entry, listen),
					timeline,
					message,
				),
				h("div", { class: "rules" }, ...Object.values(rules)),
				h("h2", { class: "accent" }, t("intro.next")),
				h(
					"nav",
					{ class: "shortcuts" },
					...SHORTCUTS.map(([name, description, route]) =>
						h(
							"a",
							{ class: "panel shortcut", href: route },
							h("strong", {}, t(name), h("span", { class: "arrow", "aria-hidden": "true" }, "→")),
							h("span", { class: "muted small" }, t(description)),
						),
					),
				),
			],
		}),
	);

	// One silent run shows how the timeline is read, unless the user prefers less motion.
	const firstRun = setTimeout(() => {
		if (!frame && !matchMedia("(prefers-reduced-motion: reduce)").matches) run();
	}, FIRST_RUN_DELAY_MS);
	return () => {
		clearTimeout(firstRun);
		stop();
	};
}
