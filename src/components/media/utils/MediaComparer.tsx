/*
 * Copyright (c) 2026 f78.
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

import type { MediaHTMLAttributes } from "preact";
import { useRef, useState } from "preact/hooks";

import { AudioPlayerClient } from "../../../components/media/audio/AudioPlayerClient";
import { VideoPlayerClient } from "../../../components/media/video/VideoPlayerClient";
import { formatSize, truncate } from "../../../scripts/utils";
import type { CopyrightInfo } from "../../../types";

import styles from "./MediaComparer.module.scss";

export interface ComparisonFile {
	src: string;
	name: string;
	size: number;
}

export interface ComparisonSource {
	mp4: ComparisonFile;
	webm: ComparisonFile;
	isVideo: boolean;
	sizeChange: number;
}

interface Props {
	sources: ComparisonSource[];
}

export function MediaComparer({ sources }: Props) {
	const [selected, setSelected] = useState<string>();
	const [linked, setLinked] = useState(true);
	const [mp4Duration, setMP4Duration] = useState(0);
	const [webmDuration, setWebMDuration] = useState(0);

	const mp4Player = useRef<HTMLVideoElement>(null);
	const webmPlayer = useRef<HTMLVideoElement>(null);

	const source = sources.find((v) => v.mp4.name === selected);

	const mp4Props = {
		ref: mp4Player,
		src: source?.mp4.src ?? "",
		loop: true,
		createdIn: "2026",
		license: null,

		onDurationChange: (ev) => setMP4Duration(ev.currentTarget.duration),
		onTimeUpdate: (ev) => {
			if (linked && !ev.currentTarget.paused && !ev.currentTarget.ended && webmPlayer.current) {
				webmPlayer.current.currentTime = ev.currentTarget.currentTime;
			}
		},
		onPlay: () => webmPlayer.current?.pause(),
	} satisfies MediaHTMLAttributes & CopyrightInfo;

	const webmProps = {
		ref: webmPlayer,
		src: source?.webm.src ?? "",
		loop: true,
		createdIn: "2026",
		license: null,

		onDurationChange: (ev) => setWebMDuration(ev.currentTarget.duration),
		onTimeUpdate: (ev) => {
			if (linked && !ev.currentTarget.paused && !ev.currentTarget.ended && mp4Player.current) {
				mp4Player.current.currentTime = ev.currentTarget.currentTime;
			}
		},
		onPlay: () => mp4Player.current?.pause(),
	} satisfies MediaHTMLAttributes & CopyrightInfo;

	return (
		<div class="bordered-section">
			<label class={styles["picker"]}>
				<strong>Choose a file to compare:</strong>{" "}
				<select value={selected} onInput={(ev) => setSelected(ev.currentTarget.value)}>
					<option disabled selected></option>
					{sources.map((v, i) => {
						return (
							<option key={i} value={v.mp4.name}>
								{v.mp4.name}
							</option>
						);
					})}
				</select>
			</label>

			<label class={styles["link-setting"]}>
				<input
					type="checkbox"
					checked={linked}
					onInput={(ev) => setLinked(ev.currentTarget.checked)}
				/>{" "}
				Link media players together
			</label>

			{source ? (
				<div class={styles["media-players"]}>
					<figure>
						{source.isVideo ? (
							<VideoPlayerClient checkIfLoaded {...mp4Props} />
						) : (
							<AudioPlayerClient {...mp4Props} />
						)}
						<figcaption>
							{source.mp4.name}
							<span class="text-dimmer"> &middot; </span>
							{formatSize(source.mp4.size)}{" "}
							{mp4Duration && (
								<span class="text-dimmer">
									({formatSize((source.mp4.size * 8) / mp4Duration, "bitsPerSecond")})
								</span>
							)}
						</figcaption>
					</figure>
					<figure>
						{source.isVideo ? (
							<VideoPlayerClient {...webmProps} />
						) : (
							<AudioPlayerClient {...webmProps} />
						)}
						<figcaption>
							{source.webm.name}
							<span class="text-dimmer"> &middot; </span>
							{formatSize(source.webm.size)}{" "}
							<span class="text-dimmer">
								(
								{webmDuration && (
									<>{formatSize((source.webm.size * 8) / webmDuration, "bitsPerSecond")}, </>
								)}
								{truncate(source.sizeChange, 1, false, {
									style: "percent",
									signDisplay: "exceptZero",
								})}
								)
							</span>
						</figcaption>
					</figure>
				</div>
			) : (
				<small>
					Once you've selected a file above, 2 media players will show up here; the top one plays
					the original MP4, while the bottom one shows off the new WebM file.
				</small>
			)}
		</div>
	);
}
