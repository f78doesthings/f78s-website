/*
 * Copyright (c) 2026 f78.
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

import { LICENSES, SITE_AUTHOR } from "../../../consts.tsx";
import { NullComponent } from "../../../scripts/utils/preact.ts";
import type { CopyrightInfo, LicenseType } from "../../../types.ts";
import Link from "../../nav/Link.tsx";

const MESSAGES: Record<LicenseType, string> = {
	publicDomain: "Dedicated to the public domain under the ",
	open: "Available under the ",
};

/** Displays a notice of a work's licence. */
export default function LicenseNotice({
	license = "CC-BY-SA-4.0",
	createdIn,
	createdBy = SITE_AUTHOR,
	source,
}: CopyrightInfo) {
	const { icons: Icons = NullComponent, url, ...details } = license ? LICENSES[license] : {};

	let copyrightString: string;
	let message: string;

	copyrightString =
		"type" in details && details.type === "publicDomain"
			? `By ${createdBy}${createdIn ? `, ${createdIn}` : ""}. `
			: `© ${createdIn ? ` ${createdIn}` : ""} ${createdBy}. `;

	message =
		"type" in details
			? MESSAGES[details.type]
			: "message" in details
				? details.message
				: " The licence has not been defined; please refer to the original source.";

	return (
		<p class="license-notice">
			<small>
				{source ? (
					<Link href={source} external>
						{copyrightString}
					</Link>
				) : (
					copyrightString
				)}
				{message}
				{"title" in details && (
					<>
						{url ? (
							<Link href={url} external>
								<Icons /> {details.title}
							</Link>
						) : (
							details.title
						)}{" "}
						licence.
					</>
				)}
			</small>
		</p>
	);
}
