import { createHash } from "node:crypto";
import type { CollectionEntry } from "astro:content";

export const homeCard = {
	title: "I build software and better ways to build it.",
	tag: "Portfolio",
	footer: "Software engineer & creative builder",
};

export function articleCard({ data }: CollectionEntry<"blog">) {
	return {
		title: data.title,
		tag: data.tag,
		footer: data.pubDate.toLocaleDateString("en-US", {
			dateStyle: "medium",
			timeZone: "UTC",
		}),
	};
}

export function cardURL(id: string, card: typeof homeCard) {
	// Bump the template version when changing the artwork.
	const version = createHash("sha256")
		.update("v2:" + JSON.stringify(card))
		.digest("hex")
		.slice(0, 12);
	return `/open-graph/${id}.png?v=${version}`;
}
