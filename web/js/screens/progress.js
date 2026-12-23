/** Progress overview: three totals and a tile for every character. */

import { overview } from "../practice.js";
import { t } from "../strings.js";
import { button, h, morseNode, page } from "../ui.js";

const STATUSES = { known: "progress.known", learning: "progress.learning", new: "progress.new" };

export function progressOverview({ show, progress, audio }) {
	const { characters, known, accuracy, streak } = overview(progress);
	const totals = [
		[`${known}/${characters.length}`, "progress.known_total"],
		[accuracy === null ? "–" : `${Math.round(accuracy * 100)}%`, "practice.right_answers"],
		[streak, "progress.streak"],
	];
	const detail = h("p", { class: "center muted", role: "status" }, t("progress.hint"));

	const describe = ({ char, status, correct, wrong }) =>
		status === "new"
			? t("progress.not_practised", { char })
			: t("progress.detail", { char, correct, wrong });

	const tile = (item) => {
		const showDetail = () => (detail.textContent = describe(item));
		return h(
			"button",
			{
				type: "button",
				class: `char-tile ${item.status}`,
				"aria-label": describe(item),
				onclick: () => audio.play(item.morse),
				onpointerenter: showDetail,
				onfocus: showDetail,
			},
			item.char,
			morseNode(item.morse),
		);
	};

	show(
		page({
			title: t("progress.title"),
			subtitle: t("progress.subtitle"),
			back: [t("common.tagasi_avalehele"), "#/"],
			body: [
				h(
					"div",
					{ class: "facts center" },
					...totals.map(([value, label]) =>
						h("p", { class: "panel" }, h("strong", {}, String(value)), h("span", { class: "muted" }, t(label))),
					),
				),
				h("div", { class: "char-grid" }, ...characters.map(tile)),
				detail,
				h(
					"ul",
					{ class: "legend small" },
					...Object.entries(STATUSES).map(([status, name]) =>
						h("li", {}, h("span", { class: `swatch ${status}` }), t(name)),
					),
				),
				h(
					"div",
					{ class: "row" },
					button(t("practice.start"), () => (location.hash = "#/tanane"), "primary"),
				),
			],
		}),
	);
}
