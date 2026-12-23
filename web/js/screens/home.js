/** Home menu, introduction and the two "choose one" hubs. */

import { t } from "../strings.js";
import { currentTheme, setTheme } from "../theme.js";
import { button, h, page, segmented } from "../ui.js";

const goTo = (route) => () => (location.hash = route);
const BACK_HOME = [t("common.tagasi_avalehele"), "#/"];

export function home({ show, progress }) {
	const entries = [
		["home.tutvustus", "home.caption_intro", "#/tutvustus"],
		["home.ope", "home.caption_learn", "#/ope"],
		["home.harjutused", "home.caption_practice", "#/harjutused"],
		["home.test", "home.caption_test", "#/test"],
		["home.sandbox", "home.caption_sandbox", "#/sandbox"],
	];
	const themes = [
		["light", t("home.theme_light")],
		["dark", t("home.theme_dark")],
	];
	show(
		page({
			title: t("home.morsekoodi_rakendus"),
			subtitle: t("home.programm_morsekoodi_oppimiseks_harjutamiseks"),
			narrow: true,
			body: [
				h(
					"nav",
					{ class: "menu" },
					...entries.map(([label, caption, route]) =>
						h(
							"div",
							{},
							button(t(label), goTo(route), "primary large"),
							h("p", { class: "muted small" }, t(caption)),
						),
					),
				),
				segmented(themes, currentTheme(), (theme) => setTheme(theme, progress.storage)),
			],
		}),
	);
}

export function introduction({ show }) {
	const block = (heading, text) =>
		h("section", { class: "panel" }, h("h2", {}, t(heading)), h("p", { class: "lines" }, t(text)));
	show(
		page({
			title: t("home.tutvustus"),
			back: BACK_HOME,
			body: [
				block("intro.timing_heading", "home.morsekood_moodab_aega_uhikutes"),
				block("intro.modes_heading", "home.ope_voimaldab_flashcard_meetodi"),
			],
		}),
	);
}

/** Two large tiles; each option is [symbol, label, description, route]. */
function hub(title, subtitle, options) {
	return ({ show }) =>
		show(
			page({
				title: t(title),
				subtitle: t(subtitle),
				back: BACK_HOME,
				body: [
					h(
						"div",
						{ class: "tiles" },
						...options.map(([symbol, label, description, route]) =>
							h(
								"div",
								{ class: "panel tile" },
								h("span", { class: "symbol", "aria-hidden": "true" }, symbol),
								button(t(label), goTo(route), "primary large"),
								h("p", { class: "muted" }, t(description)),
							),
						),
					),
				],
			}),
		);
}

export const learnHub = hub("hub.learn_title", "hub.learn_subtitle", [
	["A ·—", "home.ope_cards", "hub.cards_description", "#/ope/kaardid"],
	["♪ ·—·", "home.koch", "hub.koch_description", "#/ope/koch"],
]);

export const practiceHub = hub("hub.practice_title", "hub.practice_subtitle", [
	["A ⇄ ·—", "home.translation", "hub.translation_description", "#/harjutused/tolkimine"],
	["⌨ —·—", "home.keyer", "hub.keyer_description", "#/harjutused/voti"],
]);
