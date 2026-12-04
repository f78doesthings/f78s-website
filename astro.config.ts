/*
 * Copyright (c) 2026 f78.
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

import * as child_process from "node:child_process";

import { satteri } from "@astrojs/markdown-satteri";
import mdx from "@astrojs/mdx";
import preact from "@astrojs/preact";
import sitemap from "@astrojs/sitemap";
import basicSsl from "@vitejs/plugin-basic-ssl";
import { readingTime } from "@xsynaptic/satteri-reading-time";
import { defineConfig, envField, fontProviders, sharpImageService } from "astro/config";
import consola from "consola";
import { simpleGit } from "simple-git";
import Icons from "unplugin-icons/vite";

import packageJSON from "./package.json";
import { satteriHastExternalLinks } from "./plugins/satteri/hast/external-links.ts";
import { satteriMdastLastModified } from "./plugins/satteri/mdast/last-modified.ts";
import { satteriMdastWrapText } from "./plugins/satteri/mdast/wrap-text.ts";

const git = simpleGit();

function tryExec(command: string) {
	try {
		return child_process.execSync(command, { encoding: "utf-8" }).trim();
	} catch (e) {
		consola.warn(`Failed to execute "${command}":\n `, e);
		return undefined;
	}
}

const gitBranch = (await git.branch()).current;
const gitCommit = await git.revparse(["--short", "HEAD"]);
const gitDate =
	tryExec("git log -1 --no-show-signature --format=%cI HEAD") ?? new Date().toISOString();

// https://astro.build/config
export default defineConfig({
	site: "https://f78.be",
	redirects: {
		// Compatibility for the old Jekyll site
		// (might need to handle this through Cloudflare instead...)
		"/feed.xml": "/rss.xml",

		// Add `latest` as an alias for the current version
		"/version/latest": `/version/${packageJSON.version}`,
	},
	experimental: {
		contentIntellisense: true,
	},
	prefetch: {
		defaultStrategy: "tap",
	},
	integrations: [mdx(), sitemap(), preact()],
	env: {
		schema: {
			GIT_BRANCH: envField.string({ context: "client", access: "public", default: gitBranch }),
			GIT_COMMIT: envField.string({ context: "client", access: "public", default: gitCommit }),
			GIT_COMMIT_DATE: envField.string({ context: "client", access: "public", default: gitDate }),
			SITE_LICENSE: envField.string({
				context: "client",
				access: "public",
				default: packageJSON.license,
			}),
			SITE_REPOSITORY: envField.string({
				context: "client",
				access: "public",
				default: packageJSON.repository,
			}),
			SITE_VERSION: envField.string({
				context: "client",
				access: "public",
				default: packageJSON.version,
			}),
		},
	},
	image: {
		service: sharpImageService({
			kernel: "mks2021",
			avif: {
				// AVIF images take a while to make, so lower the effort during development where size
				// doesn't matter (the effort for production could be higher, but I also don't want builds
				// to take ages)
				effort: import.meta.env.DEV ? 2 : 6,
			},
			webp: {
				// In contrast to AVIF, WebP images barely take any time to make, so this is fine
				effort: 6,
				smartDeblock: true,
				smartSubsample: true,
			},
			jpeg: {
				// Offers a bit better compression
				mozjpeg: true,
			},
			png: {
				// Not used right now, but maybe for the future
				compressionLevel: 9,
			},
		}),
	},
	vite: {
		build: {
			sourcemap: !import.meta.env.DEV,
		},
		server: {
			// Crash if port is in use
			strictPort: true,
			host: true,
		},
		plugins: [
			process.env.DEV_NO_SSL !== "1" && basicSsl(),
			Icons({
				compiler: "jsx",
				jsx: "preact",
				scale: 1,
				iconCustomizer(collection, icon, props) {
					props["data-icon"] = `${collection}:${icon}`;
				},
			}),
		],
	},
	markdown: {
		processor: satteri({
			features: {
				directive: true,
				attributes: true,
				smartPunctuation: true,
				superscript: true,
				subscript: true,
				definitionList: true,
				math: true,
				rawHtml: true,
			},
			hastPlugins: [satteriHastExternalLinks()],
			mdastPlugins: [readingTime(), satteriMdastLastModified(), satteriMdastWrapText()],
		}),
		shikiConfig: {
			themes: {
				light: "one-light",
				dark: "one-dark-pro",
			},
		},
	},
	fonts: [
		{
			provider: fontProviders.fontsource(),
			name: "Albert Sans",
			cssVariable: "--font-body",
			fallbacks: ["system-ui", "sans-serif"],
			weights: ["300 700"],
		},
		{
			provider: fontProviders.fontsource(),
			name: "Outfit",
			cssVariable: "--font-heading",
			fallbacks: ["system-ui", "sans-serif"],
			weights: ["400 800"],
		},
		{
			provider: fontProviders.fontsource(),
			name: "Cascadia Code",
			cssVariable: "--font-mono",
			fallbacks: ["monospace"],
			weights: ["300 700"],
		},
		{
			provider: fontProviders.fontsource(),
			name: "STIX Two Text",
			cssVariable: "--font-os-serif",
			fallbacks: ["serif"],
			weights: [400, 700],
		},
		{
			// This is the default font in MuseScore, an open source notation app. It's used
			// (appropriately) for some musical-related stuff, like the chord progressions in the
			// blog post for "gaze upon the stars".
			//
			// It's obtained from a submodule. Check the repository's README for more information.
			provider: fontProviders.local(),
			name: "Edwin",
			cssVariable: "--font-serif",
			fallbacks: ["serif"],
			options: {
				variants: [
					{
						weight: "normal",
						style: "normal",
						src: ["./src/assets/fonts/Edwin/Edwin-Roman.otf"],
					},
					{
						weight: "bold",
						style: "normal",
						src: ["./src/assets/fonts/Edwin/Edwin-Bold.otf"],
					},
					{
						weight: "normal",
						style: "italic",
						src: ["./src/assets/fonts/Edwin/Edwin-Italic.otf"],
					},
					{
						weight: "bold",
						style: "italic",
						src: ["./src/assets/fonts/Edwin/Edwin-BdIta.otf"],
					},
				],
			},
		},
	],
});
