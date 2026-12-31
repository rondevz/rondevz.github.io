export interface Project {
	title: string;
	artwork?: string;
	category?: string;
	description: string;
	techStack: string[];
	link?: string;
	github?: string;
	role?: string;
	contribution?: string;
	evidence?: { href: string; label: string };
}

export const contributedProjects: Project[] = [
	{
		title: "Smart Snap",
		artwork: "smart-snap",
		category: "Desktop · Ubuntu",
		description:
			"I wanted to add arrows and text to screenshots before pasting them. So I made a capture tool for Ubuntu.",
		techStack: ["Rust", "GTK4", "Cairo"],
		github: "https://github.com/rondevz/smart-snap",
		role: "Lead developer",
	},
	{
		title: "Esquils",
		artwork: "esquils",
		category: "AI agents · Experimental",
		description:
			"A collection of skills I adapt and test with coding agents, from questioning a requirement to verifying a working feature.",
		techStack: ["Claude Code", "Codex", "OpenCode"],
		github: "https://github.com/rondevz/esquils",
		role: "Lead developer",
	},
	{
		title: "Phant",
		description:
			"Desktop toolkit for PHP and Laravel teams. Manage sites, switch PHP versions, monitor services, and inspect dumps in one native app built for fast daily development.",
		techStack: ["PHP", "Laravel", "Wails"],
		link: "https://phant-app.github.io",
		role: "Lead developer",
		contribution: "Led the design, implementation, and distribution of the desktop app.",
		evidence: { href: "/blog/how-live-dumps-work-in-phant", label: "How live dump capture works" },
	},
	{
		title: "Metavision",
		artwork: "metavision",
		category: "Web · Browser extension",
		description: "See how a link will look on social media while the site is still running on localhost.",
		techStack: ["WXT", "Web Extension", "Chrome", "Firefox"],
		github: "https://github.com/rondevz/metavision",
		role: "Lead developer",
		contribution: "Led the design, implementation, and distribution of the browser extension.",
	},
	{
		title: "MoonGuard",
		description: "Keep your sites in orbit. Watch your production web apps status.",
		techStack: ["Laravel", "PHP", "Filament"],
		github: "https://github.com/taecontrol/moonguard",
	},
	{
		title: "Larvis",
		description: "PHP Interface library to communicate with MoonGuard or Krater.",
		techStack: ["Laravel", "PHP"],
		github: "https://github.com/taecontrol/larvis",
	},
];
