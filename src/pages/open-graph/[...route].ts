import { createCanvas, GlobalFonts, loadImage } from "@napi-rs/canvas";
import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { SITE_TITLE } from "../../consts";
import { articleCard, homeCard } from "../../lib/socialCard";

export async function getStaticPaths() {
	const posts = await getCollection("blog");
	return [
		{ params: { route: "site/home.png" }, props: homeCard },
		...posts.map((post) => ({ params: { route: post.id + ".png" }, props: articleCard(post) })),
	];
}

GlobalFonts.registerFromPath("public/fonts/Inter-Bold.ttf", "Inter");
GlobalFonts.registerFromPath("public/fonts/FiraCode-Bold.woff", "Fira Code");
const logo = await loadImage("public/favicon.svg");
const avatar = await loadImage("src/assets/ronald-avatar.png");

export const GET: APIRoute<typeof homeCard> = ({ props: { title, tag, footer } }) => {
	const canvas = createCanvas(1200, 630);
	const ctx = canvas.getContext("2d");
	const ink = "#201f19";
	const orange = "#ff5927";
	ctx.fillStyle = "#f8f6ef";
	ctx.fillRect(0, 0, 1200, 630);
	ctx.drawImage(logo, 68, 56, 64, 64);
	ctx.fillStyle = ink;
	ctx.font = "bold 36px Inter";
	ctx.letterSpacing = "-1.5px";
	ctx.fillText("rondevz.com", 148, 100);
	ctx.font = 'bold 25px "Fira Code"';
	ctx.letterSpacing = "1px";
	ctx.textAlign = "right";
	ctx.fillStyle = "#b6350b";
	ctx.fillText(tag.toUpperCase(), 1132, 98, 640);
	ctx.textAlign = "left";

	// Fit the headline to the available height, even for long technical terms.
	ctx.fillStyle = ink;
	for (let size = 94; size >= 12; size -= 2) {
		ctx.font = `bold ${size}px Inter`;
		ctx.letterSpacing = `-${size * 0.055}px`;
		const wrap = (width: number) => {
			const lines = [""];
			for (const word of title.split(/\s+/)) {
				const line = (lines.at(-1) + " " + word).trim();
				if (ctx.measureText(line).width > width && lines.at(-1)) lines.push(word);
				else lines[lines.length - 1] = line;
			}
			return lines;
		};
		let lines = wrap(1064);
		const step = size * 1.05;
		if (size > 12 && (lines.length * step > 304 || lines.some((line) => ctx.measureText(line).width > 1064)))
			continue;
		// Narrow the line measure until another line would be needed.
		for (let width = 1040; width > 480; width -= 24) {
			const balanced = wrap(width);
			if (balanced.length > lines.length) break;
			lines = balanced;
		}
		const first = 303 + size * 0.35 - ((lines.length - 1) * step) / 2;
		lines.forEach((line, i) => ctx.fillText(line, 65, first + i * step, 1064));
		break;
	}

	ctx.fillStyle = "#c9c6ba";
	ctx.fillRect(68, 488, 1064, 2);
	ctx.fillStyle = orange;
	ctx.fillRect(68, 486, 88, 6);
	ctx.save();
	ctx.beginPath();
	ctx.arc(104, 555, 36, 0, Math.PI * 2);
	ctx.clip();
	ctx.drawImage(avatar, 68, 519, 72, 72);
	ctx.restore();
	ctx.fillStyle = ink;
	ctx.font = "bold 32px Inter";
	ctx.letterSpacing = "-1px";
	ctx.fillText(SITE_TITLE, 158, 566);
	ctx.font = 'bold 24px "Fira Code"';
	ctx.letterSpacing = "0px";
	ctx.textAlign = "right";
	ctx.fillStyle = "#5e5a51";
	ctx.fillText(footer, 1132, 564, 650);
	return new Response(new Uint8Array(canvas.toBuffer("image/png")), { headers: { "Content-Type": "image/png" } });
};
