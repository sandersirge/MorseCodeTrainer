/** UI text lookup, mirroring `t()` in src/morsetrainer/strings.py. */

import { STRINGS } from "./data.js";

/** Text for `key`; fills `{name}` and `{name:.1f}` placeholders from `values`. */
export function t(key, values = {}) {
	const text = STRINGS[key];
	if (text === undefined) throw new Error(`Unknown text key: ${key}`);
	return text.replace(/\{(\w+)(?::\.(\d)f)?\}/g, (_match, name, digits) => {
		if (!(name in values)) throw new Error(`Text ${key} needs a value for ${name}`);
		return digits ? Number(values[name]).toFixed(Number(digits)) : String(values[name]);
	});
}

/** The desktop app breaks some labels over two lines; join them again. */
export function oneLine(text) {
	return text.replace(/-\n/g, "").replace(/\s*\n\s*/g, " ").trim();
}
