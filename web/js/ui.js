/** Small DOM helpers and the page skeleton shared by every screen. */

import { isMorse, splitMorse } from "./morse.js";
import { t } from "./strings.js";

/**
 * Create an element: `h("p", { class: "muted", onclick }, "text", child)`.
 *
 * Props starting with "on" become event listeners, `class`, `role` and names
 * with a dash become attributes, and the rest are set as properties. Strings are
 * added as text, never parsed as HTML.
 */
export function h(tag, props = {}, ...children) {
	const element = document.createElement(tag);
	for (const [name, value] of Object.entries(props)) {
		if (name.startsWith("on")) element.addEventListener(name.slice(2), value);
		else if (["class", "role"].includes(name) || name.includes("-")) element.setAttribute(name, value);
		else element[name] = value;
	}
	element.append(...children);
	return element;
}

/** `variant` is a style from style.css: primary, positive, secondary, danger or ghost. */
export function button(label, onclick, variant = "secondary") {
	return h("button", { type: "button", class: variant, onclick }, label);
}

/** A row of choices where one is active. `options` holds [value, label] pairs. */
export function segmented(options, selected, onSelect) {
	const buttons = options.map(([value, label]) =>
		h(
			"button",
			{
				type: "button",
				"aria-pressed": String(value === selected),
				onclick: (event) => {
					for (const other of buttons) {
						other.setAttribute("aria-pressed", String(other === event.currentTarget));
					}
					onSelect(value);
				},
			},
			label,
		),
	);
	return h("div", { class: "segmented", role: "group" }, ...buttons);
}

/** Single-line answer field with browser "help" (autocorrect etc.) turned off. */
export function answerField(label, onEnter) {
	return h("input", {
		type: "text",
		placeholder: label,
		"aria-label": label,
		autocomplete: "off",
		autocapitalize: "off",
		spellcheck: false,
		autocorrect: "off",
		onkeydown: (event) => {
			if (event.key === "Enter" && !event.repeat) onEnter();
		},
	});
}

/** Morse as round dots and long dashes, with a faint "/" between words. */
export function morseNode(morse) {
	const pretty = (letter) => letter.replaceAll(".", "•").replaceAll("-", "—");
	const parts = splitMorse(morse).flatMap((letters, i) => [
		...(i ? [h("span", { class: "word-break" }, "/")] : []),
		...letters.map((letter) => h("span", {}, pretty(letter))),
	]);
	return h("span", { class: "morse", role: "img", "aria-label": morse }, ...parts);
}

/** Text as it is, Morse as `morseNode`. */
export const promptNode = (text) => (isMorse(text) ? morseNode(text) : text);

/** Progress bar with a "42.0% läbitud" line; `update` takes 0 to 1. */
export function progressBar() {
	const bar = h("progress", { max: 1, value: 0, "aria-label": t("common.progress", { percent: 0 }) });
	const label = h("span", { class: "muted" });
	const update = (value) => {
		bar.value = value;
		label.textContent = t("common.progress", { percent: value * 100 });
		bar.setAttribute("aria-label", label.textContent);
	};
	update(0);
	return { bar, label, update };
}

/** Result line that screen readers announce; `show(text, isGood)`. */
export function feedbackLine() {
	const node = h("p", { class: "feedback", role: "status" });
	const show = (text, isGood = null) => {
		node.classList.remove("success", "error", "muted");
		node.classList.add({ true: "success", false: "error" }[isGood] ?? "muted");
		node.replaceChildren(h("span", { class: "fade-in" }, text));
	};
	return { node, show };
}

/**
 * The card every screen is built on.
 *
 * `back` is [label, route or function], `footer` up to three nodes (left, centre, right)
 * and `fill` stretches the body instead of centring it.
 */
export function page({ title, subtitle, back, corner, body, footer, narrow = false, fill = false }) {
	const header = h("header", { class: "page-header" });
	if (back) {
		const [label, target] = back;
		const leave = typeof target === "function" ? target : () => (location.hash = target);
		corner = button(`← ${label}`, leave, "ghost");
	}
	if (corner) {
		corner.classList.add("corner");
		header.append(corner);
	}
	header.append(h("h1", { tabIndex: -1 }, title));
	if (subtitle) header.append(h("p", { class: "subtitle muted" }, subtitle));
	const card = h(
		"section",
		{ class: narrow ? "page narrow" : "page" },
		header,
		h("div", { class: fill ? "page-body fill" : "page-body" }, ...body),
	);
	if (footer) card.append(h("footer", { class: "page-footer" }, ...footer));
	return card;
}

/** A short message with one button, e.g. at the end of an exercise. */
export function messagePage(title, message, onOk) {
	return page({
		title,
		narrow: true,
		body: [
			h("p", { class: "center lines" }, message),
			h("div", { class: "row" }, button(t("common.ok"), onOk, "primary large")),
		],
	});
}
