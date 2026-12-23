/** Flashcards: choose a deck, flip cards, say whether you knew them. */

import { LETTERS, NUMBERS, SYMBOLS } from "../data.js";
import { t } from "../strings.js";
import { weightedOrder } from "../training.js";
import { button, h, messagePage, morseNode, page, progressBar } from "../ui.js";

const DECKS = [
	["flashcards.opi_tahti", LETTERS],
	["flashcards.opi_numbreid", NUMBERS],
	["flashcards.opi_kirjavahemarke", SYMBOLS],
];

export function flashcards({ show, progress, audio }) {
	function showMenu() {
		audio.stop();
		show(
			page({
				title: t("flashcards.sumbolitega_tutvumine"),
				subtitle: t("flashcards.vali_kategooria_mida_soovid"),
				back: [t("common.tagasi"), "#/ope"],
				narrow: true,
				body: [
					h(
						"div",
						{ class: "menu" },
						...DECKS.map(([title, deck]) =>
							button(t(title), () => showDeck(t(title), deck), "primary large"),
						),
					),
				],
			}),
		);
	}

	function showDeck(title, deck) {
		// Weak characters tend to come first; the 0.2 keeps well-known ones in the mix.
		const cards = weightedOrder(deck, ([char]) => 0.2 + progress.weakness(char));
		let index = 0;
		let flipped = false;

		const { bar, label, update } = progressBar();
		const card = h("button", { type: "button", class: "panel flashcard", onclick: flip });
		const rating = h(
			"div",
			{ class: "row" },
			button(t("flashcards.knew_it"), () => rate(true), "positive"),
			button(t("flashcards.did_not_know"), () => rate(false), "danger"),
		);
		const previous = button(t("common.liigu_tagasi"), () => move(-1));
		const next = button(t("common.liigu_edasi"), () => move(1));
		const listen = button(t("flashcards.kuula_heli"), () => audio.play(cards[index][1]));

		function render() {
			const [char, morse] = cards[index];
			const upper = char.toUpperCase();
			const face = upper === char ? char : `${upper} ${char}`;
			card.replaceChildren(h("span", { class: "fade-in" }, flipped ? morseNode(morse) : face));
			update(index / (cards.length - 1));
			rating.hidden = !flipped;
			listen.hidden = !flipped || !audio.available;
			previous.disabled = index === 0;
			next.textContent =
				index === cards.length - 1 ? t("common.lopeta_treening") : t("common.liigu_edasi");
		}

		function flip() {
			flipped = !flipped;
			render();
		}

		function rate(knewIt) {
			const [char] = cards[index];
			progress.record({ [char]: knewIt ? [1, 0] : [0, 1] });
			move(1);
			card.focus(); // the rating buttons are hidden now
		}

		function move(step) {
			audio.stop();
			if (index + step >= cards.length) {
				show(messagePage(t("common.lopp"), t("flashcards.tubli_too_koik_kaardid"), showMenu));
				return;
			}
			index += step;
			flipped = false;
			render();
		}

		render();
		show(
			page({
				title,
				back: [t("common.tagasi_valikute_juurde"), showMenu],
				body: [
					h("div", { class: "stack center" }, bar, label),
					card,
					h("div", { class: "flashcard-rating" }, rating),
				],
				footer: [
					previous,
					h("div", { class: "row" }, button(t("flashcards.poora_kaarti"), flip, "primary large"), listen),
					next,
				],
			}),
			card,
		);
	}

	showMenu();
}
