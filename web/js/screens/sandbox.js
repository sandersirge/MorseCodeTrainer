/** Sandbox: free translation, the audio settings shared by all exercises, and WAV download. */

import { renderWav } from "../audio.js";
import { AUDIO_LIMITS } from "../data.js";
import { MorseError, morseToText, normalizeMorse, textToMorse } from "../morse.js";
import { oneLine, t } from "../strings.js";
import { button, feedbackLine, h, page, segmented } from "../ui.js";

const FILE_NAME = "tõlge.wav";

function download(buffer, fileName) {
	const url = URL.createObjectURL(new Blob([buffer], { type: "audio/wav" }));
	h("a", { href: url, download: fileName }).click();
	setTimeout(() => URL.revokeObjectURL(url), 10_000); // after the download has started
}

export function sandbox({ show, progress, audio }) {
	let toMorse = true;
	let morse = ""; // what the audio buttons use

	const inputLabel = h("span");
	const outputLabel = h("span");
	const input = h("textarea", {
		placeholder: t("sandbox.sisesta_algtekst_morsekood_siia"),
		spellcheck: false,
		autocapitalize: "off",
	});
	const output = h("textarea", { readOnly: true, placeholder: t("sandbox.kliki_tolgi_et_kuvada") });
	const feedback = feedbackLine();
	const play = button(
		t("common.esita_heli"),
		() => {
			audio.play(morse, () => (stop.disabled = true));
			stop.disabled = !audio.available;
		},
		"positive",
	);
	const stop = button(t("audio.peata_heli"), () => audio.stop(), "danger");
	stop.disabled = true;
	const save = button(t("audio.salvesta_heli"), () =>
		download(renderWav(morse, progress.audio), FILE_NAME),
	);

	function render() {
		inputLabel.textContent = t(toMorse ? "sandbox.tekst" : "sandbox.morse");
		outputLabel.textContent = t(toMorse ? "sandbox.morse" : "sandbox.tekst");
		play.disabled = !morse || !audio.available;
		save.disabled = !morse;
	}

	function translate() {
		audio.stop();
		feedback.show("");
		try {
			output.value = toMorse ? textToMorse(input.value) : morseToText(input.value);
			morse = toMorse ? output.value : normalizeMorse(input.value);
		} catch (error) {
			if (!(error instanceof MorseError)) throw error;
			output.value = "";
			morse = "";
			feedback.show(error.message, false);
		}
		render();
	}

	function clear() {
		input.value = "";
		translate();
		input.focus();
	}

	const directions = [
		[true, t("common.tekst_morse")],
		[false, t("common.morse_tekst")],
	];
	const translationPanel = h(
		"section",
		{ class: "panel stack" },
		segmented(directions, toMorse, (value) => {
			toMorse = value;
			clear();
		}),
		h("label", {}, inputLabel, input),
		h(
			"div",
			{ class: "row" },
			button(t("sandbox.tolgi"), translate, "primary"),
			button(t("sandbox.puhasta"), clear),
		),
		h("label", {}, outputLabel, output),
		feedback.node,
	);

	const audioPanel = h(
		"section",
		{ class: "panel stack" },
		h("h2", {}, t("audio.helisatted_ja_salvestus")),
		h("p", { class: "muted small" }, oneLine(t("audio.kehtivad_koigis_harjutustes_kui"))),
		...(audio.available
			? []
			: [h("p", { class: "error" }, t("audio.heliseadet_ei_leitud_esitamine"))]),
		...audioSliders(progress, () => audio.stop()),
		h("div", { class: "row" }, play, stop, save),
	);

	render();
	show(
		page({
			title: t("sandbox.sandbox_tolkimine"),
			subtitle: t("sandbox.katseta_erinevaid_tolkesuundi_muuda"),
			back: [t("common.tagasi_avalehele"), "#/"],
			body: [h("div", { class: "sandbox" }, translationPanel, audioPanel)],
		}),
		input,
	);
}

/** Volume, speeds and pitch. All are redrawn together, since the character speed caps the overall speed. */
function audioSliders(progress, onChange) {
	const { minWpm, maxWpm, minHz, maxHz } = AUDIO_LIMITS;
	const definitions = [
		["volume", "audio.helitugevus", 0, 1, 0.01, (value) => `${Math.round(value * 100)}%`],
		["wpm", "audio.tahtede_kiirus", minWpm, maxWpm, 1, (value) => `${value} WPM`],
		["effective_wpm", "audio.uldine_kiirus", minWpm, maxWpm, 1, (value) => `${value} WPM`],
		["frequency_hz", "audio.helikorgus", minHz, maxHz, 10, (value) => `${Math.round(value)} Hz`],
	];
	const sliders = definitions.map(([key, title, min, max, step, format]) => {
		const input = h("input", { type: "range", min, max, step });
		const value = h("output");
		input.addEventListener("input", () => {
			onChange();
			progress.updateAudio({ [key]: Number(input.value) });
			renderAll();
		});
		const render = () => {
			input.value = progress.audio[key];
			input.style.setProperty("--fill", `${((input.value - min) / (max - min)) * 100}%`);
			value.textContent = format(progress.audio[key]);
		};
		const label = h(
			"label",
			{ class: "slider" },
			h("span", {}, oneLine(t(title)), value),
			input,
		);
		return { label, render };
	});
	const renderAll = () => sliders.forEach(({ render }) => render());
	renderAll();
	return sliders.map(({ label }) => label);
}
