import { getCollection } from "astro:content";
import { OGImageRoute } from "astro-og-canvas";

const posts = await getCollection("blog");

const pages: Record<string, { title: string; description: string }> = Object.fromEntries(
	posts.map(({ id, data }) => [id, { title: data.title, description: data.description + "  ·  Ronald Pereira" }]),
);
pages["site/home"] = {
	title: "I build software and better ways to build it.",
	description: "Ronald Pereira  /  Software engineer & creative builder",
};

export const { getStaticPaths, GET } = await OGImageRoute({
	getSlug: (path) => `${path}.png`,
	pages,
	getImageOptions: (_path, page) => ({
		title: page.title,
		description: page.description,
		bgGradient: [
			[248, 246, 239],
			[248, 246, 239],
		],
		border: { color: [255, 96, 37], width: 18 },
		padding: 70,
		font: {
			title: {
				size: 66,
				lineHeight: 1.1,
				weight: "Black",
				color: [182, 53, 11],
			},
			description: {
				size: 33,
				lineHeight: 1.25,
				weight: "Normal",
				color: [30, 41, 59],
			},
		},
		fonts: [
			"./public/fonts/Inter-Regular.ttf",
			"./public/fonts/Inter-Bold.ttf",
			"./public/fonts/Inter-SemiBold.ttf",
			"./public/fonts/Inter-Black.ttf",
		],
	}),
});
