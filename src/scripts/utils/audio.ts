/*
 * Copyright (c) 2026 f78.
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

import { signal } from "@preact/signals";

const audioContext = signal<AudioContext>();
const connectedMedia = signal(new Map<HTMLMediaElement, MediaContext>());
const playingMedia = signal(new Set<HTMLMediaElement>());

export interface MediaContext {
	context: AudioContext;
	source?: MediaElementAudioSourceNode | MediaStreamAudioSourceNode;
	amplifier: GainNode;
}

/** Connects a media element to the global audio context. */
export function createMediaContext(media: HTMLMediaElement): MediaContext | undefined {
	try {
		const existing = connectedMedia.value.get(media);
		if (existing) {
			return existing;
		}

		if (!audioContext.value) {
			audioContext.value = new AudioContext();
			console.debug("Created audio context:", audioContext.value);
		}

		// oxlint-disable-next-line typescript/no-unsafe-type-assertion
		const source = audioContext.value.createMediaElementSource(media);
		const amplifier = audioContext.value.createGain();
		source.connect(amplifier);
		amplifier.connect(audioContext.value.destination);

		const setPlaying = async (playing: boolean) => {
			if (playing) {
				playingMedia.value.add(media);
			} else {
				playingMedia.value.delete(media);
			}

			const currentContext = audioContext.peek();
			if (playingMedia.value.size > 0) {
				await currentContext?.resume();
			} else {
				await currentContext?.suspend();
			}
		};

		media.addEventListener("play", () => setPlaying(true));
		media.addEventListener("pause", () => setPlaying(false));
		media.addEventListener("ended", () => setPlaying(false));
		void setPlaying(!media.paused);

		return {
			context: audioContext.value,
			source,
			amplifier,
		};
	} catch (e) {
		// Happens when media components are reloaded for some reason
		// (doesn't seem to cause any issues though)
		console.warn("Failed to connect media to global audio context:", e);
		return undefined;
	}
}
