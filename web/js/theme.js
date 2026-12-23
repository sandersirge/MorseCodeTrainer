/** Light and dark mode: the system setting until the user picks one. */

const STORAGE_KEY = "morsetrainer.theme";

export const currentTheme = () => document.documentElement.dataset.theme;

export function setTheme(theme, storage) {
	document.documentElement.dataset.theme = theme;
	try {
		storage?.setItem(STORAGE_KEY, theme);
	} catch {
		// Not saved (storage full or blocked); the choice still applies to this visit.
	}
}

export function applySavedTheme(storage) {
	const saved = storage?.getItem(STORAGE_KEY);
	const system = matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
	document.documentElement.dataset.theme = ["light", "dark"].includes(saved) ? saved : system;
}
