/*
 * Copyright (c) 2026 f78.
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

import * as child_process from "node:child_process";
import EventEmitter from "node:events";
import * as fs from "node:fs/promises";
import * as path from "node:path";

import { program } from "@commander-js/extra-typings";
import a from "ansis";
import consola from "consola";

// This script bulk converts audio or video files for use with this website.

interface Placeholder {
	pattern: RegExp;
	replacement: string;
	required?: boolean;
}

interface Format {
	/** The allowed input file extensions, i.e. `mp4`, `wav`, ... */
	inputFormats: string[];

	/**
	 * The command to run for each output file type.
	 *
	 * Supports the following placeholders (see `placeholders` below):
	 *
	 * - `%f`: The path to the `ffmpeg` executable, followed by `-hide_banner -y` (required)
	 * - `%i`: `-i` followed by the path to the input file (required)
	 * - `%o`: The path to the output file (required)
	 * - `%%`: A literal `%` character
	 *
	 * If any required placeholder is missing, the string instead represents output parameters for
	 * FFmpeg, as if it was in the following format: `%f %i VALUE %o`
	 */
	outputCommand: string;

	/** The output file extension. */
	outputExtension: string;
}

const aacEncoders = ["aac_at", "libfdk_aac", "aac", "none"];
const videoFormats = ["mp4", "mkv", "webm", "mov", "flv"];
const losslessAudioFormats = ["flac", "alac", "wav", "aif", "aiff"];
const lossyAudioFormats = ["mp3", "m4a", "ogg", "opus"];
const audioFormats = [...losslessAudioFormats, ...lossyAudioFormats];
const allFormats = [...videoFormats, ...audioFormats];

program
	.name("npm run convert --")
	.showHelpAfterError(true)
	.argument("<inputs...>", "The input files to convert.")
	.requiredOption("-o, --output <output>", "The directory to place the converted files in.")
	.option(
		"-f, --output-format <format>",
		"The output format to use. \n" +
			'- "mp4" encodes the media as MP4 (H.264/AAC). This option is deprecated.\n' +
			'- "webm" encodes the media as WebM (VP9/Opus).',
		"webm",
	)
	.option(
		"-p, --max-processes <number>",
		"The maximum number of ffmpeg processes to spawn at once. Useful when bulk converting video files.",
		"1",
	)
	.option(
		"-a, --aac-encoder <encoder>",
		'The AAC encoder to use with the "mp4" output format, which is deprecated. Refer to the FFmpeg AAC encoding guide for more information.',
		"libfdk_aac",
	)
	.option(
		"-A, --no-audio",
		"Removes the audio stream entirely, equivalent to FFmpeg's `-an`.\n" +
			"This has no effect when using an audio file as input.",
	)
	.option("-F, --ffmpeg-path <path>", 'The path to the "ffmpeg" executable.', "ffmpeg")
	.action(
		async (
			inputPaths,
			{ ffmpegPath: ffmpeg, output, outputFormat, maxProcesses: threads, aacEncoder, audio },
		) => {
			consola.log(inputPaths);
			if (!aacEncoders.includes(aacEncoder)) {
				consola.fatal(
					`Unknown AAC encoder "${aacEncoder}". Only the following values are allowed: ${aacEncoders.join(", ")}`,
				);
				return;
			}

			if (aacEncoder === "none") {
				consola.warn(
					`The option "--aac-encoder none" (or "-a none") is deprecated. Use -A or --no-audio instead.`,
				);
				audio = false;
			}

			let maxProcesses = parseInt(threads);
			if (!isFinite(maxProcesses) || maxProcesses < 1) {
				maxProcesses = 1;
			} else if (maxProcesses > 8) {
				maxProcesses = 8;
			}

			const h264Flags =
				"-c:v libx264 -crf 28 -preset:v veryslow -profile:v main -r 60 -pix_fmt yuv420p";
			const aacFlags = `-c:a ${aacEncoder === "none" ? "libfdk_aac" : aacEncoder} -b:a 128k -ar 44100 -movflags +faststart`;

			const opusFlags = `-c:a libopus -b:a 160k -ar 48000`;
			const vp9BaseFlags = `%f %i -c:v libvpx-vp9 -crf 38 -b:v 0 -r 60 -pix_fmt yuv420p -g 240 -aq-mode complexity -tune-content screen -cpu-used 0 -row-mt 1`;
			const vp9Flags = `${vp9BaseFlags} -pass 1 -an -f null ${process.platform === "win32" ? "NUL" : "/dev/null"} && ${vp9BaseFlags} -pass 2 ${audio ? opusFlags : "-an"} %o`;

			/** @see {@linkcode Format} */
			const formats: Record<string, Format[]> = {
				mp4: [
					{
						inputFormats: videoFormats,
						outputCommand: `${h264Flags} ${audio ? aacFlags : "-an"}`,
						outputExtension: "mp4",
					},
					{
						inputFormats: audioFormats,
						outputCommand: aacFlags,
						outputExtension: "m4a",
					},
				],
				webm: [
					{
						inputFormats: videoFormats,
						outputCommand: vp9Flags,
						outputExtension: "webm",
					},
					{
						inputFormats: audioFormats,
						outputCommand: opusFlags,
						outputExtension: "webm",
					},
				],
			};
			if (!(outputFormat in formats)) {
				consola.fatal(
					`Unknown output format "${outputFormat}". Only the following values are allowed: ${Object.keys(formats).join(", ")}`,
				);
				return;
			}

			if (outputFormat === "mp4") {
				consola.warn('The "mp4" output format is deprecated. Please use "webm" for new media.');
			}

			const resolvedPaths: string[] = [];
			for (const inputPath of inputPaths) {
				const stats = await fs.stat(inputPath);
				if (!stats.isDirectory()) {
					resolvedPaths.push(inputPath);
					continue;
				}

				for await (const dirent of await fs.opendir(inputPath)) {
					if (!dirent.isFile()) {
						continue;
					}

					const inputExtension = path.extname(dirent.name);
					const inputType = inputExtension.substring(1).toLowerCase();
					const format = formats[outputFormat].find((other) =>
						other.inputFormats.includes(inputType),
					);
					if (format) {
						resolvedPaths.push(path.join(dirent.parentPath, dirent.name));
					}
				}
			}

			const outputStats = await fs.stat(output).catch(() => undefined);
			const emitter = new EventEmitter<{ exited: [] }>();
			let spawned = 0;
			for (const resolvedPath of resolvedPaths) {
				const inputName = path.basename(resolvedPath);
				const inputExtension = path.extname(inputName);
				const inputType = inputExtension.substring(1).toLowerCase();
				const format = formats[outputFormat].find((other) =>
					other.inputFormats.includes(inputType),
				);
				if (!format) {
					consola.error(
						`Expected input file type to be one of ${allFormats.join(", ")}, but got ${inputExtension}.\nFull path: ${resolvedPath}`,
					);
					continue;
				}

				if (lossyAudioFormats.includes(inputType)) {
					consola.warn(
						"The given audio file",
						a.yellow(resolvedPath),
						"is already in a lossy format. Please switch to a lossless format to avoid additional audio degradation.",
					);
				}

				const outputPath = outputStats?.isFile()
					? output
					: path.join(output, inputName.replace(inputExtension, `.${format.outputExtension}`));
				const placeholders: Placeholder[] = [
					{
						pattern: /(?<!(?<!%)%)%f/g,
						replacement: `"${ffmpeg}" -hide_banner -y`,
						required: true,
					},
					{
						pattern: /(?<!(?<!%)%)%i/g,
						replacement: `-i "${resolvedPath}"`,
						required: true,
					},
					{
						pattern: /(?<!(?<!%)%)%o/g,
						replacement: `"${outputPath}"`,
						required: true,
					},
					{
						pattern: /%%/g,
						replacement: "%",
					},
				];

				let command = format.outputCommand;
				for (const { pattern, required } of placeholders) {
					if (required && !pattern.test(command)) {
						command = `%f %i ${command} %o`;
						break;
					}
				}

				for (const { pattern, replacement } of placeholders) {
					command = command.replace(pattern, replacement);
				}

				const trySpawnProcess = () => {
					if (spawned >= maxProcesses) {
						return false;
					}

					spawned++;
					const child = child_process.spawn(command, {
						shell: true,
						stdio: "inherit",
					});
					child.on("exit", () => {
						spawned--;
						emitter.emit("exited");
					});
					emitter.off("exited", trySpawnProcess);
					return true;
				};

				if (!trySpawnProcess()) {
					emitter.on("exited", trySpawnProcess);
				}
			}
		},
	)
	.parse();
