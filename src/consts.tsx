/*
 * Copyright (c) 2026 f78.
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

import { GIT_BRANCH } from "astro:env/client";
import CibCreativeCommons from "~icons/cib/creative-commons";
import CibCreativeCommonsBy from "~icons/cib/creative-commons-by";
import CibCreativeCommonsSa from "~icons/cib/creative-commons-sa";
import CibCreativeCommonsZero from "~icons/cib/creative-commons-zero";
import ArchiveIcon from "~icons/fluent/archive-20-regular";
import BetaIcon from "~icons/fluent/beaker-20-regular";
import AlphaIcon from "~icons/fluent/bug-20-regular";
import ReleaseCandidateIcon from "~icons/fluent/multiselect-20-regular";
import NewIcon from "~icons/fluent/new-20-regular";
import PauseIcon from "~icons/fluent/pause-circle-20-regular";
import MajorUpdateIcon from "~icons/fluent/rocket-20-regular";
import MinorUpdateIcon from "~icons/fluent/sparkle-20-regular";
import RegularUpdateIcon from "~icons/fluent/star-emphasis-20-regular";
import DevIcon from "~icons/fluent/warning-20-regular";
import HotfixIcon from "~icons/fluent/wrench-20-regular";
import MajorUpdateEmoji from "~icons/noto/rocket";
import RegularUpdateEmoji from "~icons/noto/shooting-star";
import MinorUpdateEmoji from "~icons/noto/star";
import HotfixEmoji from "~icons/noto/wrench";

import type {
	Badge,
	BadgeType,
	KnownLicense,
	License,
	PrereleaseInfo,
	PrereleaseType,
	UpdateSize,
	UpdateSizeInfo,
} from "./types";

/** Whether this is an in-development build of the website. */
export const IS_DEV = import.meta.env.DEV || GIT_BRANCH !== "main";

export const SITE_TITLE = "f78's website";
export const SITE_DESCRIPTION = "Hi! I'm f78, a 22-year-old guy from Belgium who does things.";
export const SITE_LANGUAGE = "en-GB-oxendict";
export const SITE_AUTHOR = "f78";
export const BLOG_TITLE = "f78's Blog of Things";

export const BADGE_TYPES = ["new", "inactive", "archived", "beta", "alpha"] as const;
export const BADGES: Record<BadgeType, Badge> = {
	new: {
		title: "New!",
		description: "This was added fairly recently. Don't expect too much here.",
		icon: NewIcon,
	},
	beta: {
		title: "Beta",
		description:
			"This part of the website is still being worked on. Report any issues you find on GitHub.",
		icon: BetaIcon,
	},
	alpha: {
		title: "Alpha",
		description:
			"This part of the website is especially experimental and unstable. Here be dragons.",
		icon: AlphaIcon,
	},
	inactive: {
		title: "Inactive",
		description:
			"I'm not currently planning to use this platform, but I might use it (again) in the future.",
		icon: PauseIcon,
		inactive: true,
	},
	archived: {
		title: "Archived",
		description:
			"I will no longer be using this. If you want newer content, you'll have to go to a different platform.",
		icon: ArchiveIcon,
		inactive: true,
	},
};

export const PRERELEASE_TYPE_ORDER = ["dev", "alpha", "beta", "rc"] as const;
export const PRERELEASE_TYPES: Record<PrereleaseType, PrereleaseInfo> = {
	dev: {
		longTitle: "Early development version",
		shortTitle: "Dev build",
		description:
			"Anything goes in these very early builds. You shouldn't expect too much from them.",
		icon: DevIcon,
	},
	alpha: {
		longTitle: "Alpha version",
		shortTitle: "Alpha",
		description:
			"In this early phase, new features are constantly being worked on. These can be unstable at times, so beware.",
		icon: AlphaIcon,
	},
	beta: {
		longTitle: "Beta version",
		shortTitle: "Beta",
		description:
			"Most features have been determined at this point, but they may still be tinkered with.",
		icon: BetaIcon,
	},
	rc: {
		longTitle: "Release candidate build",
		shortTitle: "Release candidate",
		description:
			"This is the final stretch! Assuming no major bugs arise, the version will soon make its way to the main website.",
		icon: ReleaseCandidateIcon,
	},
};

export const UPDATE_SIZE_TYPES = ["hotfix", "minor", "regular", "major"] as const;

export const UPDATE_SIZES: Record<UpdateSize, UpdateSizeInfo> = {
	hotfix: {
		longTitle: "Tiny update / Hotfix",
		shortTitle: "Tiny/Hotfix",
		description:
			"An update that brings some bugfixes, very small tweaks or behind-the-scenes changes.",
		flavorText: ["is here to fix some bugs.", "See what got fixed"],
		icon: HotfixIcon,
		emoji: HotfixEmoji,
	},
	minor: {
		longTitle: "Minor update",
		shortTitle: "Minor",
		description: "An update containing some minor changes.",
		flavorText: ["has released.", "See what changed"],
		icon: MinorUpdateIcon,
		emoji: MinorUpdateEmoji,
	},
	regular: {
		longTitle: "Regular update",
		shortTitle: "Regular",
		description: "An update that adds a new major feature or expands upon some.",
		flavorText: ["just dropped!", "See what's new"],
		icon: RegularUpdateIcon,
		emoji: RegularUpdateEmoji,
	},
	major: {
		longTitle: "Major update",
		shortTitle: "Major",
		description: "A significant update with big features and many more changes!",
		flavorText: ["just launched, with some big changes!", "See what's new"],
		icon: MajorUpdateIcon,
		emoji: MajorUpdateEmoji,
	},
};

export const KNOWN_LICENSES = ["CC-BY-4.0", "CC-BY-SA-4.0", "MIT", "CC0-1.0", "ARR"] as const;
export const LICENSES: Record<KnownLicense, License> = {
	"CC-BY-4.0": {
		icons: () => (
			<>
				<CibCreativeCommons />
				<CibCreativeCommonsBy />
			</>
		),
		title: "CC BY 4.0",
		url: "https://creativecommons.org/licenses/by/4.0/",
		type: "open",
	},
	"CC-BY-SA-4.0": {
		icons: () => (
			<>
				<CibCreativeCommons />
				<CibCreativeCommonsBy />
				<CibCreativeCommonsSa />
			</>
		),
		title: "CC BY-SA 4.0",
		url: "https://creativecommons.org/licenses/by-sa/4.0/",
		type: "open",
	},
	MIT: {
		title: "MIT",
		url: "https://spdx.org/licenses/MIT.html",
		type: "open",
	},
	"CC0-1.0": {
		icons: () => (
			<>
				<CibCreativeCommons />
				<CibCreativeCommonsZero />
			</>
		),
		title: "CC0-1.0",
		url: "https://creativecommons.org/publicdomain/zero/1.0/",
		type: "publicDomain",
	},
	ARR: {
		message: "All rights reserved.",
	},
};
