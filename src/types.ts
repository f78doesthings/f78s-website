/*
 * Copyright (c) 2026 f78.
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

import type { CollectionEntry } from "astro:content";
import type { JSX, SVGAttributes } from "preact";
import type { DefaultLogFields } from "simple-git";

import {
	type BADGE_TYPES,
	KNOWN_LICENSES,
	type PRERELEASE_TYPE_ORDER,
	type UPDATE_SIZE_TYPES,
} from "./consts.tsx";

//#region Badges & tags

export type BadgeType = (typeof BADGE_TYPES)[number];

export interface Badge {
	icon: IconComponent;
	title: string;
	description: string;
	inactive?: boolean;
}

//#endregion

//#region Licensing & copyright

export type KnownLicense = (typeof KNOWN_LICENSES)[number];

export type LicenseType = "publicDomain" | "open";

interface BaseLicense {
	icons?: IconComponent;
	url?: string;
}

interface CommonLicense extends BaseLicense {
	title: string;
	type: LicenseType;
}

interface CustomLicense extends BaseLicense {
	message: string;
}

/** Information about a licence. */
export type License = CommonLicense | CustomLicense;

/** Information about the copyright and/or licence of a work. */
export interface CopyrightInfo {
	/**
	 * The licence this work is under. If `null`, the licence is considered unknown.
	 *
	 * @default CC-BY-SA-4.0
	 */
	license?: KnownLicense | null;

	/** The year(s) this work was created in. */
	createdIn?: string;

	/**
	 * The creator of this work.
	 *
	 * @default SITE_AUTHOR (f78)
	 */
	createdBy?: string;

	/** The source of this work. */
	source?: string;
}

//#endregion

//#region Media

export type MediaSource = string | Promise<{ default: string }> | null | undefined;

export interface MediaInfo extends CopyrightInfo {
	/**
	 * The media file to embed.
	 *
	 * You can pass `import(path)` to this like you would for images. This is the recommended approach
	 * for local media files.
	 */
	src?: MediaSource;
}

//#endregion

//#region Site versioning

export type PrereleaseType = (typeof PRERELEASE_TYPE_ORDER)[number];
export interface PrereleaseInfo {
	longTitle: string;
	shortTitle: string;
	description: string;
	icon: IconComponent;
}

export type UpdateSize = (typeof UPDATE_SIZE_TYPES)[number];
export interface UpdateSizeInfo {
	longTitle: string;
	shortTitle: string;
	description: string;
	flavorText: [string, string];
	icon: IconComponent;
	emoji: IconComponent;
}

export interface VersionInfo {
	/** The semantic version string. */
	id: string; // Named `id` for use with content collections

	/** The tag message, if it has one. */
	message?: string;

	/** Indicates what kind of pre-release version this is. `undefined` means it's a stable version. */
	prerelease?: PrereleaseType;

	/** The stable version that preceded this one. */
	prevStable?: string;

	/** The pre-release version that preceded this one. */
	prevPrerelease?: string;

	/** The stable version that follows this one. */
	nextStable?: string;

	/** The pre-release version that follows this one. */
	nextPrerelease?: string;

	/** The date of the version's most recent commit, in strict ISO format. */
	date?: string;

	/** The commits made since the last stable version. */
	stableCommits?: DefaultLogFields[];

	/** The commits made since the last pre-release version. */
	prereleaseCommits?: DefaultLogFields[];
}

//#endregion

//#region Preferences

export enum ImageRotation {
	never,
	preferNo,
	preferYes,
}

export enum PreferenceLevel {
	basic,
	advanced,
	expert,
}

//#endregion

//#region Miscellaneous

export type IconComponent = (props: SVGAttributes<SVGSVGElement>) => JSX.Element;

export type Replace<T, U> = Omit<T, keyof U> & U;

/** All values including `null` but not `undefined`. */
export type NotUndefined = {} | null;

export type LinkData = CollectionEntry<"links">["data"] & {
	id: string;
};

//#endregion
