/** Entry point: shared services and routing. The part after "#" in the URL selects the screen. */

import { AudioPlayer } from "./audio.js";
import { Progress } from "./progress.js";
import { flashcards } from "./screens/flashcards.js";
import { home, learnHub, practiceHub } from "./screens/home.js";
import { introduction } from "./screens/introduction.js";
import { keyer } from "./screens/keyer.js";
import { koch } from "./screens/koch.js";
import { practice } from "./screens/practice.js";
import { progressOverview } from "./screens/progress.js";
import { sandbox } from "./screens/sandbox.js";
import { timedTest } from "./screens/timedTest.js";
import { translation } from "./screens/translation.js";
import { applySavedTheme } from "./theme.js";

/**
 * Each screen is a function that receives the shared context and calls
 * `context.show(node)` whenever it wants to replace the visible page. It may
 * return a cleanup function, which runs when the user leaves the screen.
 */
const SCREENS = {
	"#/": home,
	"#/tanane": practice,
	"#/edenemine": progressOverview,
	"#/tutvustus": introduction,
	"#/ope": learnHub,
	"#/ope/kaardid": flashcards,
	"#/ope/koch": koch,
	"#/harjutused": practiceHub,
	"#/harjutused/tolkimine": translation,
	"#/harjutused/voti": keyer,
	"#/test": timedTest,
	"#/sandbox": sandbox,
};

/** localStorage, or null when the browser blocks it (progress then lasts until reload). */
function openStorage() {
	try {
		return window.localStorage;
	} catch {
		return null;
	}
}

const container = document.getElementById("app");
const progress = new Progress(openStorage());
const audio = new AudioPlayer(() => progress.audio);
const context = {
	progress,
	audio,
	/** Show a page and move focus to `focusTarget`, by default the heading. */
	show(node, focusTarget = node.querySelector("h1")) {
		container.replaceChildren(node);
		window.scrollTo(0, 0);
		focusTarget.focus();
	},
};
let leaveScreen = null;

function openScreen() {
	leaveScreen?.();
	audio.stop();
	const screen = SCREENS[location.hash] ?? home;
	leaveScreen = screen(context) ?? null;
}

applySavedTheme(progress.storage);
window.addEventListener("hashchange", openScreen);
openScreen();
