/*
 * Copyright (c) 2026 f78.
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

import { defineHastPlugin } from "satteri";

import { html } from "../../utils";

export function satteriHastExternalLinks() {
	return defineHastPlugin({
		name: "external-links",
		element: {
			filter: ["a"],
			visit(node, ctx) {
				const href = node.properties.href;
				if (typeof href !== "string" || href === "") {
					ctx.setProperty(node, "tabindex", "-1");
					return;
				}

				ctx.setProperty(node, "tabindex", "0");
				if (!href.startsWith("http")) {
					return;
				}

				ctx.setProperty(node, "rel", "nofollow noopener noreferrer");
				if (ctx.data.astro?.frontmatter?.layout?.endsWith("OSPage.astro")) {
					// For pages that are part of PaigeOS 2000, external links are opened in a new tab,
					// and also use a different icon
					ctx.setProperty(node, "target", "_blank");
					ctx.appendChild(
						node,
						html`<svg
							class="external-icon"
							xmlns="http://www.w3.org/2000/svg"
							width="1em"
							height="1em"
							viewBox="0 0 24 24"
							data-icon="pixelarticons:external-link-sharp"
						>
							<path d="M0 0h24v24H0z" fill="none" />
							<g fill="currentColor">
								<path
									d="M11 5H3v2h8zM5 7H3v12h2zm14 12H3v2h16zm0-6h-2v6h2zm-8 0H9v2h2zm2-2h-2v2h2zm2-2h-2v2h2zm2-2h-2v2h2zm2-2h-2v2h2zm2-2h-2v8h2z"
								/>
								<path d="M21 3h-8v2h8z" />
							</g>
						</svg>`,
					);
				} else {
					// Insert an extra space before the icon
					ctx.appendChild(node, { type: "text", value: " " });
					ctx.appendChild(
						node,
						html`<svg
							class="external-icon"
							xmlns="http://www.w3.org/2000/svg"
							width="1em"
							height="1em"
							viewBox="0 0 16 16"
							data-icon="fluent:open-16-regular"
						>
							<rect width="16" height="16" fill="none" />
							<path
								fill="currentColor"
								d="M4.5 3A1.5 1.5 0 0 0 3 4.5v7A1.5 1.5 0 0 0 4.5 13h7a1.5 1.5 0 0 0 1.5-1.5V9.27a.5.5 0 0 1 1 0v2.23a2.5 2.5 0 0 1-2.5 2.5h-7A2.5 2.5 0 0 1 2 11.5v-7A2.5 2.5 0 0 1 4.5 2h2.23a.5.5 0 0 1 0 1zm4.27-.5a.5.5 0 0 1 .5-.5h4.23a.5.5 0 0 1 .5.5v4.23a.5.5 0 0 1-1 0V3.708L9.623 7.084a.5.5 0 1 1-.707-.707L12.293 3H9.269a.5.5 0 0 1-.5-.5"
							/>
						</svg>`,
					);
				}
			},
		},
	});
}
