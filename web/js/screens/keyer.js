/** Straight-key practice: hold Space or the pad to send, and see what was decoded. */

import { WORDS } from "../data.js";
import { KeyerDecoder } from "../keyer.js";
import { textToMorse } from "../morse.js";
import { scoreCopy } from "../scoring.js";
import { t } from "../strings.js";
import { pick } from "../training.js";
import { button, feedbackLine, h, morseNode, page } from "../ui.js";

const MAX_WORD_LENGTH = 5; // short words are easier to key
const TICK_MS = 40;
const KEYER_WORDS = WORDS.filter((word) => word.length <= MAX_WORD_LENGTH);

export function keyer({ show, progress, audio }) {
	const { wpm } = progress.audio;
	const decoder = new KeyerDecoder(1200 / wpm);
	let target = "";
	let counted = false; // each attempt goes into the statistics once

	const targetText = h("p", { class: "target" });
	const targetMorse = h("p", { class: "muted" });
	const pad = h("div", { class: "panel pad" }, t("keyer.pad"));
	const sentMorse = h("p", { class: "feedback" });
	const sentText = h("p", { class: "feedback target" });
	const feedback = feedbackLine();
	const speed = h("p", { class: "muted small center" });

	function renderSent() {
		sentMorse.replaceChildren(decoder.morse ? morseNode(decoder.morse) : "");
		sentText.textContent = decoder.text;
		const parts = [t("keyer.speed", { wpm })];
		if (decoder.wpm) parts.push(t("keyer.your_speed", { wpm: decoder.wpm }));
		speed.textContent = parts.join("  ·  ");
	}

	function keyDown(event) {
		if (decoder.isDown) return;
		decoder.keyDown(event.timeStamp);
		audio.startTone();
		pad.classList.add("down");
	}

	function keyUp(event) {
		if (!decoder.isDown) return;
		decoder.keyUp(event.timeStamp);
		audio.stopTone();
		pad.classList.remove("down");
		renderSent();
	}

	/** Space always keys here, even when a button has focus (Enter still presses it). */
	function onSpace(handler) {
		return (event) => {
			if (event.code !== "Space") return;
			event.preventDefault();
			handler(event);
		};
	}

	function clear() {
		decoder.clear();
		counted = false;
		feedback.show("");
		renderSent();
	}

	function newWord() {
		target = pick(KEYER_WORDS).toUpperCase();
		targetText.textContent = t("keyer.target", { word: target });
		targetMorse.replaceChildren(morseNode(textToMorse(target)));
		clear();
	}

	function check() {
		decoder.finishLetter();
		renderSent();
		if (decoder.text && !counted) {
			counted = true;
			progress.record(scoreCopy(target, decoder.text).perChar);
		}
		const correct = decoder.matches(target);
		feedback.show(t(correct ? "keyer.correct" : "keyer.wrong"), correct);
	}

	pad.addEventListener("pointerdown", (event) => {
		if (event.button !== 0) return;
		pad.setPointerCapture(event.pointerId); // so the release arrives even outside the pad
		keyDown(event);
	});
	pad.addEventListener("pointerup", keyUp);
	pad.addEventListener("pointercancel", keyUp);
	pad.addEventListener("contextmenu", (event) => event.preventDefault());

	const listeners = [
		["keydown", onSpace(keyDown)],
		["keyup", onSpace(keyUp)],
		["blur", keyUp], // the release would go to another window
	];
	for (const [type, listener] of listeners) window.addEventListener(type, listener);
	const ticker = setInterval(() => {
		const before = decoder.letter;
		decoder.tick(performance.now());
		if (decoder.letter !== before) renderSent();
	}, TICK_MS);

	newWord();
	show(
		page({
			title: t("keyer.title"),
			subtitle: t("keyer.intro"),
			back: [t("common.tagasi"), "#/harjutused"],
			body: [
				h("div", { class: "stack center" }, targetText, targetMorse),
				pad,
				h("div", { class: "stack" }, sentMorse, sentText, feedback.node, speed),
			],
			footer: [
				button(t("keyer.clear"), clear),
				button(t("keyer.check"), check, "primary large"),
				button(t("keyer.new_word"), newWord),
			],
		}),
	);

	return () => {
		clearInterval(ticker);
		for (const [type, listener] of listeners) window.removeEventListener(type, listener);
	};
}
