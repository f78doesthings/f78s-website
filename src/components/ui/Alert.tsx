/*
 * Copyright (c) 2026 f78.
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

import clsx from "clsx";
import type { BlockquoteHTMLAttributes } from "preact";
import ImportantIcon from "~icons/fluent/chat-warning-24-regular";
import CautionIcon from "~icons/fluent/error-circle-24-regular";
import NoteIcon from "~icons/fluent/info-24-regular";
import TipIcon from "~icons/fluent/lightbulb-24-regular";
import WarningIcon from "~icons/fluent/warning-24-regular";

import { PRERELEASE_TYPES } from "../../consts";
import type { IconComponent, PrereleaseType } from "../../types";

import styles from "./Alert.module.scss";

export type AlertType = keyof typeof alertTypes;

interface AlertProps extends BlockquoteHTMLAttributes {
	type: PrereleaseType | AlertType;
}

interface AlertInfo {
	title: string;
	icon: IconComponent;
}

const alertTypes = {
	note: {
		title: "Hey!",
		icon: NoteIcon,
	},
	tip: {
		title: "Fun fact!",
		icon: TipIcon,
	},
	important: {
		title: "Heads up!",
		icon: ImportantIcon,
	},
	warning: {
		title: "Warning!",
		icon: WarningIcon,
	},
	caution: {
		title: "Watch out!",
		icon: CautionIcon,
	},
} satisfies Record<string, AlertInfo>;

/** A GitHub-style alert box with some additional flavour. */
export function Alert({ type, children, ...props }: AlertProps) {
	const alertInfo = alertTypes[type as AlertType];
	const prereleaseInfo = PRERELEASE_TYPES[type as PrereleaseType];

	const Icon = alertInfo?.icon ?? prereleaseInfo?.icon;
	const title = alertInfo?.title ?? prereleaseInfo?.longTitle;

	return (
		<blockquote class={clsx(styles.alert, styles[`alert-${type}`])} {...props}>
			<div class={styles["alert-type"]}>
				<Icon />
				{title}
			</div>
			{children}
		</blockquote>
	);
}
