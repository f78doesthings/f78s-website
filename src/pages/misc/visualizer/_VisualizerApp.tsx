/*
 * Copyright (c) 2026 f78.
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

import { useSignal } from "@preact/signals";
import { useSignalRef } from "@preact/signals/utils";
import type { ComponentChildren } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import TuxLogo from "~icons/devicon/linux";
import SupportedIcon from "~icons/fluent/checkmark-circle-20-regular";
import NotApplicableIcon from "~icons/fluent/circle-hint-20-regular";
import SystemAudioIcon from "~icons/fluent/desktop-speaker-20-regular";
import NotSupportedIcon from "~icons/fluent/dismiss-circle-20-regular";
import AudioFileIcon from "~icons/fluent/document-20-regular";
import MicrophoneIcon from "~icons/fluent/mic-20-regular";
import DemoIcon from "~icons/fluent/music-note-2-20-regular";
import StartCaptureIcon from "~icons/fluent/record-20-regular";
import StopCaptureIcon from "~icons/fluent/record-stop-20-regular";
import PartialSupportIcon from "~icons/fluent/subtract-circle-20-regular";
import SafariLogo from "~icons/icon-park/browser-safari";
import AndroidLogo from "~icons/logos/android-icon";
import IOSLogo from "~icons/logos/apple";
import ChromeLogo from "~icons/logos/chrome";
import MacOSLogo from "~icons/logos/macos-icon";
import WindowsLogo from "~icons/logos/microsoft-windows-icon";
import WarningEmoji from "~icons/noto/warning";
import FirefoxLogo from "~icons/thesvg-color/firefox-browser";

import { VisualizerSelector } from "../../../components/media/audio/visualizers/VisualizerSelector";
import { MediaControls } from "../../../components/media/utils/MediaControls";
import {
	MediaShortcutResponse,
	type MediaShortcutAnimation,
} from "../../../components/media/utils/MediaShortcutResponse";
import Link from "../../../components/nav/Link";
import { FilePicker } from "../../../components/ui/FilePicker";
import { type MediaContext } from "../../../scripts/utils/audio";
import { useEventTarget } from "../../../scripts/utils/preact";
import type { IconComponent } from "../../../types";

import styles from "./_VisualizerApp.module.scss";

interface Props {
	demoSources: [name: string, src: string][];
}

const audioMimeTypeRegex = /^(audio|video)\//;

interface InputSourceInfo {
	icon: IconComponent;
	title: string;
	description: string;
}

const INPUT_SOURCES = {
	file: {
		icon: AudioFileIcon,
		title: "Audio File",
		description: "Play any supported audio file stored on your device.",
	},
	demo: {
		icon: DemoIcon,
		title: "Demo",
		description: "Quickly try out the visualizer with an audio file from the website.",
	},
	microphone: {
		icon: MicrophoneIcon,
		title: "Microphone (beta)",
		description: "Visualize audio coming from your microphone.",
	},
	system: {
		icon: SystemAudioIcon,
		title: "System Audio (limited support)",
		description: "Visualize audio from a browser tab or your system.",
	},
} satisfies Record<string, InputSourceInfo>;

type InputSource = keyof typeof INPUT_SOURCES;

interface SupportDisplayProps {
	children?: ComponentChildren;
	legend?: boolean;
}

interface BaseSupportDisplayProps extends SupportDisplayProps {
	id: string;
	description: string;
	icon: ComponentChildren;
}

function SupportDisplay({ children, legend, id, description, icon }: BaseSupportDisplayProps) {
	const column = (
		<td class={styles[id]} title={description}>
			{icon}
			{children}
		</td>
	);
	return legend ? (
		<tr>
			{column}
			<td>{description}</td>
		</tr>
	) : (
		column
	);
}

const Supported = (props: SupportDisplayProps) => (
	<SupportDisplay
		id="supported"
		description="Fully supported"
		icon={<SupportedIcon />}
		{...props}
	/>
);

const PartialSupport = (props: SupportDisplayProps) => (
	<SupportDisplay
		id="partial-support"
		description="Partial support; can only capture other browser tabs"
		icon={<PartialSupportIcon />}
		{...props}
	/>
);

const NotSupported = (props: SupportDisplayProps) => (
	<SupportDisplay
		id="not-supported"
		description="Not supported"
		icon={<NotSupportedIcon />}
		{...props}
	/>
);

const NotApplicable = (props: SupportDisplayProps) => (
	<SupportDisplay
		id="not-applicable"
		description="Not applicable; the browser doesn't support this OS"
		icon={<NotApplicableIcon />}
		{...props}
	/>
);

export function VisualizerApp({ demoSources }: Props) {
	const [inputSource, setInputSource] = useState<InputSource>("file");

	const audio = useRef<HTMLAudioElement>(null);
	const filePicker = useRef<HTMLInputElement>(null);
	const audioSource = useRef<MediaElementAudioSourceNode>(undefined);
	const lastFileURL = useRef<string>(undefined);
	const doNotUnload = useRef(false);

	const root = useSignalRef<HTMLDivElement | null>(null);
	const contentContainer = useSignalRef<HTMLDivElement | null>(null);
	const mediaAnimation = useSignal<MediaShortcutAnimation>({});

	const isPaused = useSignal(true);
	const media = useSignal<MediaContext>();
	const src = useSignal("");
	const activeStream = useSignal<MediaStreamAudioSourceNode>();

	const unloadAudio = (stream?: MediaStream) => {
		console.debug("endMediaStream", stream, activeStream.value);
		if (stream) {
			for (const track of stream.getTracks()) {
				track.stop();
			}
			return;
		}

		if (activeStream.value) {
			unloadAudio(activeStream.value.mediaStream);
			activeStream.value.disconnect();
			activeStream.value = undefined;
		}

		if (lastFileURL.current) {
			URL.revokeObjectURL(lastFileURL.current);
			lastFileURL.current = undefined;
		}
	};

	useEffect(() => {
		// Initialize if needed
		if (!media.value) {
			const context = new AudioContext();
			const amplifier = context.createGain();
			amplifier.connect(context.destination);
			media.value = {
				context,
				amplifier,
			};
		}

		if (audio.current && !audioSource.current) {
			try {
				const source = media.value.context.createMediaElementSource(audio.current);
				source.connect(media.value.amplifier);
				audioSource.current = source;
			} catch (e) {
				console.warn("Failed to create audio source node:\n", e);
			}
		}

		// Remove any loaded audio since we changed sources
		console.debug("doNotUnload", doNotUnload.current);
		if (!doNotUnload.current) {
			if (filePicker.current) {
				filePicker.current.value = "";
				filePicker.current.dispatchEvent(new Event("change"));
			}

			src.value = "";
			unloadAudio();
		}
		doNotUnload.current = false;

		const source =
			inputSource === "microphone" || inputSource === "system"
				? activeStream.value
				: audioSource.current;

		media.value = {
			...media.value,
			source,
		};
		isPaused.value = true;
	}, [inputSource]);

	useEventTarget(
		() => window,
		(on) => {
			on("drop", (ev) => {
				console.debug("drop", ev);
				const files = ev.dataTransfer?.files;
				if (!files || files.length === 0) {
					return;
				}

				ev.preventDefault();
				document.body.classList.remove("dragging-file");

				if (filePicker.current) {
					doNotUnload.current = true;
					unloadAudio();
					setInputSource("file");

					filePicker.current.files = files;
					filePicker.current.dispatchEvent(new Event("change"));
				}
			});

			on("dragover", (ev) => {
				if (!ev.dataTransfer) {
					return;
				}

				// dataTransfer.files is not available here
				const fileItems = [...ev.dataTransfer.items].filter((item) => item.kind === "file");
				if (fileItems.length === 0) {
					return;
				}

				ev.preventDefault(); // Allow drop events

				// BUG: this prevents the drop event from being fired, which is not what I want
				/*if (fileItems.some((item) => audioMimeTypeRegex.test(item.type))) {
					ev.dataTransfer.dropEffect = "copy";
				} else {
					ev.dataTransfer.dropEffect = "none";
				}*/
			});

			on("dragenter", (ev) => {
				//console.debug("dragenter", ev);
				if (ev.dataTransfer && [...ev.dataTransfer.items].some((item) => item.kind === "file")) {
					document.body.classList.add("dragging-file");
					ev.preventDefault();
				}
			});

			on("dragleave", (ev) => {
				// A ton of bogus events are fired here, so we need to check if either the mouse
				// moved off the screen, or the user actually stopped dragging
				// BUG: having a window overlap with the browser may cause the drag overlay to get stuck

				const movedOffscreen =
					ev.clientX < 0 ||
					ev.clientY < 0 ||
					ev.clientX >= document.documentElement.clientWidth ||
					ev.clientY >= document.documentElement.clientHeight;
				const stoppedDragging = ev.pageX === 0 && ev.pageY === 0;
				console.debug("dragleave", ev);

				if (movedOffscreen || stoppedDragging) {
					document.body.classList.remove("dragging-file");
				}
			});

			on(
				"keydown",
				(ev) => {
					if (ev.key === "Escape") {
						document.body.classList.remove("dragging-file");
					}
				},
				{ capture: true },
			);
		},
	);

	useEventTarget(
		() => audio.current,
		(on) => {
			on("play", () => (isPaused.value = false));
			on("pause", () => (isPaused.value = true));
			on("ended", () => (isPaused.value = true));
			on("loadstart", () => (isPaused.value = true));
		},
	);

	return (
		<>
			<p>
				<strong>First, select the audio source you want to use:</strong>
			</p>
			{Object.entries(INPUT_SOURCES).map(([k, v]) => (
				<label class={styles["input-source"]} key={k}>
					<input
						type="radio"
						key={k}
						value={k}
						checked={inputSource === k}
						onChange={() => {
							// oxlint-disable-next-line typescript/no-unsafe-type-assertion
							setInputSource(k as InputSource);
						}}
					/>
					<v.icon />
					<span class={styles.title}>{v.title}</span>
					<span class={styles.description}>{v.description}</span>
				</label>
			))}

			<p>
				<strong>Then set up the selected audio source:</strong>
			</p>
			<FilePicker
				ref={filePicker}
				accept="audio/*, video/*"
				hidden={inputSource !== "file"}
				onChange={(ev) => {
					const file = ev.detail
						? [...ev.detail].find((item) => audioMimeTypeRegex.test(item.type))
						: undefined;
					if (!file || !audio.current) {
						if (!src.value) {
							ev.preventDefault();
						}
						return;
					}

					setTimeout(() => {
						if (!audio.current) {
							return;
						}

						try {
							// This only works with Safari as of October 2026.
							//
							// Other browsers only support using MediaStream here (and worse, doing that seems
							// to completely bypass the Web Audio API, rendering it useless!)
							audio.current.srcObject = file;
							src.value = "";
						} catch (e) {
							console.debug(
								"Failed to assign File to srcObject, falling back to src + createObjectURL.\n",
								e,
							);
							unloadAudio();
							lastFileURL.current = src.value = URL.createObjectURL(file);
						}
					});
				}}
			/>
			{inputSource === "file" && (
				<p>
					Don't have any audio files to play?{" "}
					<Link href="https://fie.nl.tab.digital/s/q7ntrLN2bz9grzX?dir=/Music" external>
						I've got you covered.
					</Link>
					<br />
					<small>
						You can also drag and drop files onto this page at any time! While you can load video
						files, the video itself is not displayed for now.
					</small>
				</p>
			)}
			{inputSource === "demo" && (
				<>
					<label>
						Choose one of these audio clips from the website:
						<select
							class={styles["demo-picker"]}
							onChange={(ev) => {
								src.value = ev.currentTarget.value;
							}}
						>
							<option disabled selected></option>
							{demoSources.map(([name, newSrc], i) => (
								<option key={i} value={newSrc} selected={src.value === newSrc}>
									{name}
								</option>
							))}
						</select>
					</label>
					<p>
						These are now encoded as <b>160kbps Opus</b> files{" "}
						<span class="text-dim">(the actual bitrate is usually a bit higher)</span>. The quality
						should be sufficient for most people, but audiophiles may want to consider supplying
						their own lossless audio files instead.
					</p>
					<p>
						<small>
							Files marked with <code>[Legacy AAC]</code> are left over from when the website used
							to encode audio as 128kbps AAC, and are kept here for reference. If you want to do a
							listening comparison, go to the{" "}
							<Link href={"/version/0.5.0-beta.1#media-enhancements"}>
								changelog page for 0.5.0-beta.1
							</Link>
							.
						</small>
					</p>
				</>
			)}
			{inputSource === "system" && (
				<>
					<p>
						<WarningEmoji /> Capturing system audio this way is <strong>poorly supported</strong> in
						browsers. You may have better luck piping system audio through a virtual microphone.
					</p>
					<p>
						Here are my findings so far as of November 2026, but you can also check{" "}
						<Link
							external
							href="https://caniuse.com/mdn-api_mediadevices_getdisplaymedia_audio_capture_support"
						>
							Can I use
						</Link>{" "}
						for more up-to-date information{" "}
						<small>
							(though it may claim it's not fully supported in Chrome on macOS, which is false
							according to the footnote below)
						</small>
						:
					</p>
					<table class={styles["system-audio-support"]}>
						<thead>
							<tr>
								<th></th>
								<th>
									<WindowsLogo /> Windows
								</th>
								<th>
									<MacOSLogo fill="currentcolor" /> macOS
								</th>
								<th>
									<TuxLogo /> Linux
								</th>
								<th>
									<AndroidLogo /> Android
								</th>
								<th>
									<IOSLogo fill="currentcolor" /> iOS
								</th>
							</tr>
						</thead>
						<tbody>
							<tr>
								<th>
									<ChromeLogo /> Chrome
								</th>
								<Supported />
								<Supported>
									<sup>
										<Link href="#user-content-fn-1" data-footnote-ref>
											1
										</Link>
									</sup>
								</Supported>
								<PartialSupport />
								<NotSupported />
								<NotSupported />
							</tr>
							<tr>
								<th>
									<FirefoxLogo /> Firefox
								</th>
								<NotSupported />
								<NotSupported />
								<NotSupported />
								<NotSupported />
								<NotSupported />
							</tr>
							<tr>
								<th>
									<SafariLogo /> Safari
								</th>
								<NotApplicable />
								<NotSupported />
								<NotApplicable />
								<NotApplicable />
								<NotSupported />
							</tr>
						</tbody>
					</table>
					<table class={styles["support-legend"]}>
						<tbody>
							<Supported legend />
							<PartialSupport legend />
							<NotSupported legend />
							<NotApplicable legend />
						</tbody>
					</table>
					<ol id="footnotes">
						<li id="user-content-fn-1">
							Requires at least Chromium 141 and macOS 14.2.{" "}
							<Link
								external
								href="https://blog.addpipe.com/getdisplaymedia-allows-capturing-the-screen-with-system-sounds-on-chrome-on-macos/"
							>
								Source
							</Link>
						</li>
					</ol>
				</>
			)}
			{(inputSource === "microphone" || inputSource === "system") && (
				<button
					class="btn"
					onClick={async () => {
						if (activeStream.value) {
							return unloadAudio();
						}

						// Audio should be stereo and unprocessed
						const AUDIO_SETTINGS: MediaTrackConstraints = {
							channelCount: 2,
							autoGainControl: false,
							echoCancellation: false,
							noiseSuppression: false,
						};

						const stream =
							inputSource === "system"
								? await navigator.mediaDevices.getDisplayMedia({
										audio: AUDIO_SETTINGS,
									})
								: await navigator.mediaDevices.getUserMedia({
										audio: AUDIO_SETTINGS,
									});

						const tracks = stream.getAudioTracks();
						const currentMedia = media.peek();
						if (!currentMedia || !audio.current || tracks.length === 0) {
							console.warn("Failed to get audio stream, aborting");
							return unloadAudio(stream);
						}

						for (const track of tracks) {
							track.addEventListener("ended", () => {
								console.info("An audio track has ended. Stopping the capture.");
								unloadAudio();
							});
						}

						// Note that we do not hook up this stream to the amplifier/output,
						// as that might result in a nasty feedback loop.
						const source = currentMedia.context.createMediaStreamSource(stream);
						activeStream.value = source;
						isPaused.value = false;
						media.value = {
							...currentMedia,
							source,
						};
					}}
				>
					{activeStream.value ? (
						<>
							<StopCaptureIcon /> Stop Capturing
						</>
					) : (
						<>
							<StartCaptureIcon /> Start Capturing
						</>
					)}
				</button>
			)}
			{inputSource === "microphone" && (
				<p>
					This will always use your default microphone. Support for choosing a different microphone
					may be added in the future.
					<br />
					<small>
						Linux users should be able to use <strong>PulseAudio Volume Control</strong> to change
						the microphone your browser uses, or even allow it to capture system audio.
					</small>
				</p>
			)}

			<p>
				<strong>Now sit back and enjoy the show!</strong>
			</p>
			<div class={styles["visualizer-app"]} ref={root} tabIndex={0}>
				<div class={styles.content} ref={contentContainer}>
					<VisualizerSelector media={media} class={styles.visualizer} paused={isPaused} noPause />
					<MediaShortcutResponse animation={mediaAnimation.value} />
				</div>
				<MediaControls
					class={styles.controls}
					media={media}
					mediaRoot={root}
					clickTarget={contentContainer}
					mediaAnimation={mediaAnimation}
				/>
				<audio src={src} ref={audio} />
			</div>
		</>
	);
}
