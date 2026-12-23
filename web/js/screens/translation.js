/** Translation drills: pick a source and a direction, then translate item by item. */

import { TRANSLATION_SENTENCES } from "../data.js";
import { t } from "../strings.js";
import { TranslationDrill, wordDrill } from "../training.js";
import {
	answerField,
	button,
	feedbackLine,
	h,
	messagePage,
	page,
	progressBar,
	promptNode,
	segmented,
} from "../ui.js";

const HINT_AFTER_FAILURES = 5;
const TITLES = { text_to_morse: "common.tekst_morse", morse_to_text: "common.morse_tekst" };

export function translation({ show, progress, audio }) {
	let source = "fixed";

	function showMenu() {
		audio.stop();
		const sources = [
			["fixed", t("translation.source_fixed")],
			["random", t("translation.source_random")],
		];
		show(
			page({
				title: t("translation.tolkimise_harjutamine"),
				subtitle: t("translation.vali_suund_milles_soovid"),
				back: [t("common.tagasi"), "#/harjutused"],
				narrow: true,
				body: [
					segmented(sources, source, (value) => (source = value)),
					h("p", { class: "center muted small" }, t("translation.source_hint")),
					h(
						"div",
						{ class: "row" },
						...Object.entries(TITLES).map(([direction, title]) =>
							button(t(title), () => showDrill(direction), "primary large"),
						),
					),
				],
			}),
		);
	}

	function showDrill(direction) {
		const texts =
			source === "random" ? wordDrill((char) => progress.weakness(char)) : TRANSLATION_SENTENCES;
		const drill = new TranslationDrill(texts, direction, progress);
		const lastIndex = drill.items.length - 1;
		let failures = 0;

		const { bar, label, update } = progressBar();
		const prompt = h("div", { class: "panel prompt" });
		const placeholder = drill.toMorse
			? t("translation.sisesta_morsekood_nt")
			: t("translation.sisesta_tekst");
		const entry = answerField(placeholder, check);
		const feedback = feedbackLine();
		const hintLine = h("p", { class: "feedback muted small" });
		const hint = button(t("translation.naita_vihjet"), () => {
			hintLine.textContent = t("translation.hint", { answer: drill.answer });
		});
		const listen = button(t("common.esita_heli"), () => audio.play(drill.prompt));
		listen.hidden = drill.toMorse || !audio.available;
		const previous = button(t("common.liigu_tagasi"), () => move(-1));
		const next = button("", () => move(1));

		function render() {
			failures = 0;
			prompt.replaceChildren(promptNode(drill.prompt));
			update(drill.index / lastIndex);
			entry.value = "";
			feedback.show("");
			hintLine.textContent = "";
			hint.disabled = true;
			previous.disabled = drill.index === 0;
			next.textContent =
				drill.index === lastIndex ? t("common.lopeta_treening") : t("common.liigu_edasi");
		}

		function check() {
			if (drill.check(entry.value)) {
				failures = 0;
				hint.disabled = true;
				hintLine.textContent = "";
				feedback.show(t("translation.oige_vastus_tubli_too"), true);
				return;
			}
			failures += 1;
			feedback.show(t("translation.vale_vastus_proovi_uuesti"), false);
			if (failures === HINT_AFTER_FAILURES) {
				hint.disabled = false;
				hintLine.textContent = t("translation.vihje_on_saadaval_kui");
			}
		}

		function move(step) {
			audio.stop();
			if (drill.index + step > lastIndex) {
				show(messagePage(t("common.lopp"), t("translation.tubli_joudsid_loppu_vajuta"), showMenu));
				return;
			}
			drill.index += step;
			render();
			entry.focus();
		}

		render();
		show(
			page({
				title: t(TITLES[direction]),
				back: [t("common.tagasi_valikute_juurde"), showMenu],
				body: [
					h("div", { class: "stack center" }, bar, label),
					prompt,
					entry,
					h("div", {}, feedback.node, hintLine),
				],
				footer: [
					previous,
					h(
						"div",
						{ class: "row" },
						hint,
						button(t("translation.kontrolli_vastust"), check, "primary"),
						listen,
					),
					next,
				],
			}),
			entry,
		);
	}

	showMenu();
}
