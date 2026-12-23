/**
 * Morse sound (port of services/morse_audio.py and services/audio_player.py).
 *
 * Playback and the WAV file use the same rendered samples, so a saved file
 * sounds exactly like what was played.
 */

import { splitMorse } from "./morse.js";

const SAMPLE_RATE = 44100;
// Fade every tone in and out so it doesn't start or stop with a click.
const FADE_SECONDS = 0.005;

/**
 * Tones and silences as [isTone, seconds].
 *
 * When the overall speed is below the character speed, letters keep their
 * speed and only the gaps grow (ARRL Farnsworth timing).
 */
export function morseEvents(morse, { wpm, effective_wpm: effective }) {
	const unit = 1.2 / wpm;
	const gapUnit = effective >= wpm ? unit : (60 * wpm - 37.2 * effective) / (wpm * effective) / 19;
	const events = [];
	splitMorse(morse).forEach((letters, wordIndex) => {
		if (wordIndex) events.push([false, 7 * gapUnit]);
		letters.forEach((letter, letterIndex) => {
			if (letterIndex) events.push([false, 3 * gapUnit]);
			[...letter].forEach((symbol, symbolIndex) => {
				if (symbolIndex) events.push([false, unit]);
				events.push([true, symbol === "." ? unit : 3 * unit]);
			});
		});
	});
	return events;
}

function renderTone(seconds, { volume, frequency_hz: frequency }) {
	const samples = new Float32Array(Math.round(seconds * SAMPLE_RATE));
	const fade = Math.floor(FADE_SECONDS * SAMPLE_RATE);
	const step = (2 * Math.PI * frequency) / SAMPLE_RATE;
	for (let i = 0; i < samples.length; i++) {
		const fromEdge = Math.min(i, samples.length - 1 - i);
		const gain = fromEdge < fade ? 0.5 - 0.5 * Math.cos((Math.PI * fromEdge) / fade) : 1;
		samples[i] = volume * gain * Math.sin(step * i);
	}
	return samples;
}

/** Mono samples between -1 and 1. */
export function renderSamples(morse, settings) {
	const events = morseEvents(morse, settings).map(([isTone, seconds]) => ({
		isTone,
		seconds,
		length: Math.round(seconds * SAMPLE_RATE),
	}));
	const samples = new Float32Array(events.reduce((sum, { length }) => sum + length, 0));
	const tones = new Map(); // only two lengths occur: dot and dash
	let position = 0;
	for (const { isTone, seconds, length } of events) {
		if (isTone) {
			if (!tones.has(length)) tones.set(length, renderTone(seconds, settings));
			samples.set(tones.get(length), position);
		}
		position += length;
	}
	return samples;
}

/** A 16-bit mono WAV file as an ArrayBuffer. */
export function renderWav(morse, settings) {
	const samples = renderSamples(morse, settings);
	const dataSize = samples.length * 2;
	const buffer = new ArrayBuffer(44 + dataSize);
	const view = new DataView(buffer);
	const writeText = (offset, text) =>
		[...text].forEach((char, i) => view.setUint8(offset + i, char.charCodeAt(0)));
	writeText(0, "RIFF");
	view.setUint32(4, 36 + dataSize, true);
	writeText(8, "WAVEfmt ");
	view.setUint32(16, 16, true); // size of the format block
	view.setUint16(20, 1, true); // PCM
	view.setUint16(22, 1, true); // channels
	view.setUint32(24, SAMPLE_RATE, true);
	view.setUint32(28, SAMPLE_RATE * 2, true); // bytes per second
	view.setUint16(32, 2, true); // bytes per frame
	view.setUint16(34, 16, true); // bits per sample
	writeText(36, "data");
	view.setUint32(40, dataSize, true);
	samples.forEach((sample, i) => view.setInt16(44 + i * 2, Math.round(sample * 32767), true));
	return buffer;
}

/** Plays Morse and the keyer's side tone. Does nothing where Web Audio is missing. */
export class AudioPlayer {
	#context = null;
	#playing = null;
	#tone = null;

	/** `getSettings` returns the current audio settings. */
	constructor(getSettings) {
		this.getSettings = getSettings;
		this.available = typeof AudioContext !== "undefined";
	}

	/** Browsers only allow sound after a click or key press, so the context is made on first use. */
	#ready() {
		if (!this.available) return null;
		this.#context ??= new AudioContext();
		this.#context.resume();
		return this.#context;
	}

	/**
	 * Play from the start, replacing any current sound. `onEnd` runs when it finishes or is
	 * stopped, and `overrides` replaces some of the audio settings.
	 */
	play(morse, onEnd = () => {}, overrides = {}) {
		this.stop();
		const context = this.#ready();
		if (!context || !morse) return onEnd();
		const samples = renderSamples(morse, { ...this.getSettings(), ...overrides });
		const buffer = context.createBuffer(1, samples.length, SAMPLE_RATE);
		buffer.copyToChannel(samples, 0);
		const source = context.createBufferSource();
		source.buffer = buffer;
		const gain = context.createGain();
		source.connect(gain).connect(context.destination);
		const sound = { source, gain, onEnd };
		source.onended = () => this.#finish(sound);
		this.#playing = sound;
		source.start();
	}

	stop() {
		this.stopTone();
		const sound = this.#playing;
		if (!sound) return;
		this.#fadeOut(sound);
		this.#finish(sound);
	}

	#finish(sound) {
		if (this.#playing !== sound) return; // already stopped or replaced
		this.#playing = null;
		sound.onEnd();
	}

	/** Start the side tone; it sounds until `stopTone`. */
	startTone() {
		const context = this.#ready();
		if (!context || this.#tone) return;
		const { volume, frequency_hz: frequency } = this.getSettings();
		const source = context.createOscillator();
		source.frequency.value = frequency;
		const gain = context.createGain();
		gain.gain.setValueAtTime(0, context.currentTime);
		gain.gain.linearRampToValueAtTime(volume, context.currentTime + FADE_SECONDS);
		source.connect(gain).connect(context.destination);
		source.start();
		this.#tone = { source, gain };
	}

	stopTone() {
		if (this.#tone) this.#fadeOut(this.#tone);
		this.#tone = null;
	}

	#fadeOut({ source, gain }) {
		const now = this.#context.currentTime;
		gain.gain.setTargetAtTime(0, now, FADE_SECONDS / 3);
		source.stop(now + FADE_SECONDS * 2);
	}
}
