/** Home menu with the daily practice card, and the two "choose one" hubs. */

import { overview } from "../practice.js";
import { t } from "../strings.js";
import { currentTheme, setTheme } from "../theme.js";
import { button, h, page, segmented } from "../ui.js";
import { streakText } from "./practice.js";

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
				practiceCard(progress),
				h(
					"nav",
					{ class: "menu" },
					...entries.map(([label, caption, route]) =>
						h(
							"div",
							{},
							button(t(label), goTo(route), "primary"),
							h("p", { class: "muted small caption" }, t(caption)),
						),
					),
				),
				segmented(themes, currentTheme(), (theme) => setTheme(theme, progress.storage)),
			],
		}),
	);
}

/** Today's practice, the weakest characters and the way to the overview. */
function practiceCard(progress) {
	const { weakest, accuracy, streak, doneToday } = overview(progress);
	const todo = accuracy === null ? "practice.card_new" : "practice.card_todo";
	return h(
		"section",
		{ class: doneToday ? "panel practice-card done" : "panel practice-card" },
		h(
			"div",
			{},
			h(
				"h2",
				{},
				t("practice.title"),
				...(streak ? [" ", h("span", { class: "success small" }, streakText(streak))] : []),
			),
			h("p", { class: "muted small" }, t(doneToday ? "practice.card_done" : todo)),
			...(weakest.length ? [h("p", { class: "characters" }, weakest.join(" "))] : []),
		),
		h(
			"div",
			{ class: "stack" },
			button(
				t(doneToday ? "practice.again" : "practice.start"),
				goTo("#/tanane"),
				doneToday ? "secondary" : "positive",
			),
			button(t("progress.title"), goTo("#/edenemine")),
		),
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
								button(t(label), goTo(route), "primary"),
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
