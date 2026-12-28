/** Progress overview: three totals and a tile for every character. */

import { overview } from "../practice.js";
import { t } from "../strings.js";
import { button, h, morseNode, page } from "../ui.js";

const STATUSES = { known: "progress.known", learning: "progress.learning", new: "progress.new" };

export function progressOverview(context, message = t("progress.hint")) {
	const { show, progress, audio } = context;
	const { characters, known, accuracy, streak } = overview(progress);
	const totals = [
		[`${known}/${characters.length}`, "progress.known_total"],
		[accuracy === null ? "–" : `${Math.round(accuracy * 100)}%`, "practice.right_answers"],
		[streak, "progress.streak"],
	];
	const detail = h("p", { class: "center muted", role: "status" }, message);
	const actions = h("div", { class: "row" });

	const describe = ({ char, status, correct, wrong }) =>
		status === "new"
			? t("progress.not_practised", { char })
			: t("progress.detail", { char, correct, wrong });

	const showActions = () =>
		actions.replaceChildren(
			...(progress.hasProgress ? [button(t("progress.reset"), askReset, "ghost")] : []),
			button(t("practice.start"), () => (location.hash = "#/tanane"), "primary"),
		);

	/** Replaces the buttons with the question, so nothing is deleted by one click. */
	function askReset() {
		const cancel = button(t("progress.reset_cancel"), () => {
			showActions();
			actions.firstChild.focus();
		});
		const confirm = button(
			t("progress.reset_confirm"),
			() => {
				progress.reset();
				progressOverview(context, t("progress.reset_done"));
			},
			"danger",
		);
		actions.replaceChildren(
			h("p", { class: "center error", role: "alert" }, t("progress.reset_question")),
			cancel,
			confirm,
		);
		cancel.focus();
	}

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

	showActions();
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
				actions,
			],
		}),
	);
}
