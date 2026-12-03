/*
 * Copyright (c) 2026 f78.
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

import { glob } from "astro/loaders";
import { z } from "astro/zod";
import { defineCollection } from "astro:content";
import { SITE_VERSION } from "astro:env/client";
import consola from "consola";
import type { DefaultLogFields, LogOptions } from "simple-git";

import {
	BADGE_TYPES,
	KNOWN_LICENSES,
	PRERELEASE_TYPE_ORDER,
	UPDATE_SIZE_TYPES,
} from "./consts.tsx";
import { git } from "./server-utils.ts";
import type { VersionInfo } from "./types.ts";

const blog = defineCollection({
	loader: glob({ base: "./src/content/blog", pattern: "**/*.{md,mdx}" }),
	schema: ({ image }) =>
		z.object({
			// Required for RSS (do not rename)
			/** The title of the blog post. */
			title: z.string(),

			/** A brief summary of the blog post. */
			description: z.string(),

			/** The date the blog post was published. */
			pubDate: z.coerce.date(),

			// Extra
			/** Whether this post is a draft and should not be published yet. */
			draft: z.boolean().default(false),

			/** A unique, persistent ID that is used to display a GitHub discussion using `giscus`. */
			discussionId: z.string().optional(),

			// Cover / hero image
			/** An optional cover image for the blog post. */
			heroImage: image().optional(),

			/** The alt text for the cover image. This is also used as the title in the image viewer. */
			heroAlt: z.string().default(""),

			/** The description of the cover image. This is only shown in the image viewer. */
			heroDescription: z.string().default(""),

			/**
			 * The licence of the cover image. Defaults to the standard licence for this website's content
			 * (CC-BY-SA-4.0).
			 */
			heroLicense: z.enum(KNOWN_LICENSES).nullable().default("CC-BY-SA-4.0"),

			/** The year the cover image was copyrighted under, if applicable. */
			heroCreatedIn: z.string().optional(),

			/** The copyright owner of the cover image, if applicable. */
			heroCreatedBy: z.string().optional(),

			/** The source of the cover image, if applicable. */
			heroSource: z.url().optional(),
		}),
});

const links = defineCollection({
	loader: glob({ base: "./src/content/links", pattern: "**/*.json" }),
	schema: () =>
		z.object({
			/** The name of the link. */
			title: z.string(),

			/** Some flavour text to display on the home page. */
			description: z.string(),

			/** The URL to redirect to. */
			url: z.url(),

			/** The icon for this link. */
			icon: z.string(),

			/** The sort order for this link on the home page. */
			order: z.number().default(0),

			/** An optional tag to display on the home page. */
			tags: z.enum(BADGE_TYPES).array().optional(),

			/** A list of aliases for redirecting URLs. */
			aliases: z.string().array().optional(),
		}),
});

//#region Versions

const semverRegex =
	/^v?(?<major>0|[1-9]\d*)\.(?<minor>0|[1-9]\d*)\.(?<patch>0|[1-9]\d*)(?:-(?<prerelease>(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?(?:\+(?<buildmetadata>[0-9a-zA-Z-]+(?:\.[0-9a-zA-Z-]+)*))?(?<message> +.*)?$/;

const getPrereleaseType = (version: string) => {
	const result = semverRegex.exec(version);
	const prerelease = result?.groups?.["prerelease"];
	return PRERELEASE_TYPE_ORDER.find((type) => prerelease?.startsWith(type));
};

const getPrereleaseDetails = (prereleaseText?: string) => {
	const index = PRERELEASE_TYPE_ORDER.findIndex((v) => prereleaseText?.startsWith(v));
	return index < 0
		? ([Number.MAX_SAFE_INTEGER, prereleaseText ?? ""] as const)
		: ([index, prereleaseText ?? ""] as const);
};

const jsonifyCommit = (commit: DefaultLogFields) => {
	return { ...commit };
};

/** Removes only the `v` prefix from the given tag. */
function stripTagPrefix(tag: string): string;
function stripTagPrefix(tag?: string): string | undefined;
function stripTagPrefix(tag?: string) {
	return tag?.replace(/^v/, "");
}

/** Removes only annotations from the given tag. */
function stripTagAnnotation(tag: string): string;
function stripTagAnnotation(tag?: string): string | undefined;
function stripTagAnnotation(tag?: string) {
	return tag?.replace(/ +.*$/, "");
}

const baseLogOptions = {
	strictDate: true,
	symmetric: false,
	multiLine: true,
	"--no-show-signature": true,
} as LogOptions;

// TODO: this collection can take a while to load (good thing it's only at build time)
//       also this code is turning into a mess
const versions = defineCollection({
	loader: async () => {
		consola.info("Reloading the version content collection. This may take a bit...");

		const result: VersionInfo[] = [];
		const firstCommit = await git.firstCommit();
		const { all: tags } = await git.tags(["-n"]);
		tags.sort((a, b) => {
			// Slightly ugly version comparison code to properly handle the prerelease types I use
			const matchA = semverRegex.exec(a);
			const matchB = semverRegex.exec(b);

			for (const groupName of ["major", "minor", "patch"]) {
				const partA = Number(matchA?.groups?.[groupName]);
				if (isNaN(partA)) return -1;

				const partB = Number(matchB?.groups?.[groupName]);
				if (isNaN(partB)) return 1;

				const comparison = partA - partB;
				if (comparison !== 0) return comparison;
			}

			const [preIndexA, preA] = getPrereleaseDetails(matchA?.groups?.["prerelease"]);
			const [preIndexB, preB] = getPrereleaseDetails(matchB?.groups?.["prerelease"]);
			return preIndexA === preIndexB ? preA.localeCompare(preB) : preIndexA - preIndexB;
		});

		for (let i = 0; i < tags.length; i++) {
			const [tag, ...message] = tags[i].split(/ +/);
			const prerelease = getPrereleaseType(tag);

			const prevStableIndex = tags.findLastIndex(
				(version, index) => index < i && !getPrereleaseType(version),
			);
			const prevStable = stripTagAnnotation(tags[prevStableIndex]);

			const prevPrereleaseIndex = tags.findLastIndex(
				(version, index) => index < i && getPrereleaseType(version),
			);
			const prevPrerelease = stripTagAnnotation(tags[prevPrereleaseIndex]);

			const nextStableIndex = tags.findIndex(
				(version, index) => index > i && !getPrereleaseType(version),
			);
			const nextStable = stripTagAnnotation(tags[nextStableIndex]);

			const nextPrereleaseIndex = tags.findIndex(
				(version, index) =>
					index > i &&
					(nextStableIndex < 0 || index < nextStableIndex) &&
					getPrereleaseType(version),
			);
			const nextPrerelease = stripTagAnnotation(tags[nextPrereleaseIndex]);

			const commits = await git.log({
				...baseLogOptions,
				from: prevStable ?? firstCommit,
				to: tag,
			});
			const devCommits = prerelease
				? await git.log({
						...baseLogOptions,
						from:
							(prevPrereleaseIndex > prevStableIndex ? prevPrerelease : prevStable) ?? firstCommit,
						to: tag,
					})
				: undefined;

			result.push({
				id: stripTagPrefix(tag),
				message: message.join(" "),
				prerelease,
				prevStable: stripTagPrefix(prevStable),
				prevPrerelease: stripTagPrefix(prevPrerelease),
				nextStable: stripTagPrefix(nextStable),
				nextPrerelease: stripTagPrefix(nextPrerelease),
				date: devCommits?.latest?.date ?? commits.latest?.date,
				stableCommits: commits.all.map(jsonifyCommit),
				prereleaseCommits: devCommits?.all.map(jsonifyCommit),
			});
		}

		if (result.every((v) => v.id !== SITE_VERSION)) {
			const prerelease = getPrereleaseType(SITE_VERSION);
			const prevStableIndex = tags.findLastIndex((version) => !getPrereleaseType(version));
			const prevStable = stripTagAnnotation(tags[prevStableIndex]);

			const prevPrereleaseIndex = tags.findLastIndex((version) => getPrereleaseType(version));
			const prevPrerelease = stripTagAnnotation(tags[prevPrereleaseIndex]);

			const commits = await git.log({
				...baseLogOptions,
				from: prevStable ?? firstCommit,
				to: "HEAD",
			});
			const devCommits = prerelease
				? await git.log({
						...baseLogOptions,
						from:
							(prevPrereleaseIndex > prevStableIndex ? prevPrerelease : prevStable) ?? firstCommit,
						to: "HEAD",
					})
				: undefined;

			result.push({
				id: SITE_VERSION,
				prerelease,
				prevStable: stripTagPrefix(prevStable),
				prevPrerelease: stripTagPrefix(prevPrerelease),
				stableCommits: commits.all.map(jsonifyCommit),
				prereleaseCommits: devCommits?.all.map(jsonifyCommit),
			});
		}

		return result;
	},
});

const changelogs = defineCollection({
	loader: glob({
		base: "./src/content/changelogs",
		pattern: "**/*.{md,mdx}",

		// The default generateId strips dots (and possibly other characters) from the name.
		// This isn't ideal, so we implement it ourselves here to avoid that.
		generateId: ({ entry }) => {
			const id = entry.replace(/(^\w*\/|(\/index)?\.mdx?$)/g, "");
			// console.debug(entry, "->", id);
			return id;
		},
	}),
	schema: () =>
		z.object({
			/** A short codename for this version. */
			title: z.string().optional(),

			/** The size of this update. */
			size: z.enum(UPDATE_SIZE_TYPES).optional(),
		}),
});

//#endregion

export const collections = { blog, links, versions, changelogs };
