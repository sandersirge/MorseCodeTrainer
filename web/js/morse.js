/**
 * Text <-> Morse conversion (port of utils/morse_translator.py).
 *
 * One space separates letters and three separate words. When reading Morse, a
 * newline, "/" or two or more spaces also count as a word break. Morse has no
 * letter case, so decoded text is uppercase.
 */

import { LETTERS, LETTER_ALIASES, NUMBERS, SYMBOLS } from "./data.js";
import { t } from "./strings.js";

const WORD_SEPARATOR = "   ";
const WORD_BREAK = /\s*\/\s*|\s*\n\s*|[ \t]{2,}/;

const TEXT_TO_MORSE = new Map();
const MORSE_TO_TEXT = new Map();
for (const [char, code] of [...LETTERS, ...NUMBERS, ...SYMBOLS]) {
	TEXT_TO_MORSE.set(char.toUpperCase(), code);
	MORSE_TO_TEXT.set(code, char.toUpperCase());
}
for (const [char, code] of Object.entries(LETTER_ALIASES)) {
	TEXT_TO_MORSE.set(char.toUpperCase(), code);
}

/** Input that can't be converted; `message` is ready to show to the user. */
export class MorseError extends Error {}

const wordsOf = (text) => text.split(/\s+/).filter(Boolean);

export function textToMorse(text) {
	return wordsOf(text)
		.map((word) =>
			[...word]
				.map((char) => {
					const code = TEXT_TO_MORSE.get(char.toUpperCase());
					if (!code) throw new MorseError(t("error.unsupported_character", { char }));
					return code;
				})
				.join(" "),
		)
		.join(WORD_SEPARATOR);
}

/** Words of a Morse string, each an array of letter codes. */
export function splitMorse(morse) {
	return morse
		.trim()
		.split(WORD_BREAK)
		.map(wordsOf)
		.filter((letters) => letters.length > 0);
}

/** The character for one code, or undefined. */
export const decodeLetter = (code) => MORSE_TO_TEXT.get(code);

export function morseToText(morse) {
	return splitMorse(morse)
		.map((letters) =>
			letters
				.map((code) => {
					const char = decodeLetter(code);
					if (!char) throw new MorseError(t("error.sisend_sisaldab_morsekoodi_mida"));
					return char;
				})
				.join(""),
		)
		.join(" ");
}

/** The same Morse with standard spacing. */
export function normalizeMorse(morse) {
	return splitMorse(morse)
		.map((letters) => letters.join(" "))
		.join(WORD_SEPARATOR);
}

export const isMorse = (text) => /^[.\-\s/]+$/.test(text) && text.trim() !== "";

/**
 * Uppercase, single-spaced text for comparing answers.
 *
 * Letters that share a code can't be told apart by ear or in Morse, so Õ is
 * compared as Ö (the letter its code decodes to).
 */
export function comparable(text) {
	const folded = [...text.toUpperCase()].map((char) =>
		char.toLowerCase() in LETTER_ALIASES ? decodeLetter(TEXT_TO_MORSE.get(char)) : char,
	);
	return wordsOf(folded.join("")).join(" ");
}
