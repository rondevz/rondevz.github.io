// World coordinates are screen pixels. A platform supports the runner from above.
const ledges = [
	[0, 84, 99],
	[104, 68, 80],
	[201, 77, 98],
	[299, 62, 73],
	[389, 96, 91],
	[509, 64, 69],
	[602, 110, 96],
];
const spikes = [274, 479, 660];
const gate = 687;
const dt = 1 / 120;

export function createEmberRun(effect) {
	const held = new Map();
	const collected = new Set();
	let x, y, vx, vy, facing, ground, coyote, buffer, dash, spent, checkpoint, time, remaining, finished, falls;
	function spawn() {
		const [left, , top] = ledges[checkpoint];
		x = left + 15;
		y = top;
		vx = vy = buffer = dash = 0;
		ground = true;
		spent = false;
		coyote = 0.085;
		facing = 1;
	}
	function reset() {
		collected.clear();
		held.clear();
		finished = false;
		checkpoint = falls = time = remaining = 0;
		spawn();
	}
	reset();
	function input(id, control) {
		if (finished) {
			if (control === "A") reset();
			return;
		}
		if (Math.abs(control) === 1) {
			held.set(id, control);
			facing = control;
		}
		if (control === "A" || control === -7) buffer = 0.12;
		if (control === "B" && !spent) {
			dash = 0.11;
			spent = true;
			vy = 0;
			effect("dash");
		}
	}
	function update() {
		time += dt;
		const dir = Array.from(held.values()).at(-1) ?? 0;
		if (dir) facing = dir;
		if (ground) coyote = 0.085;
		if (buffer > 0 && coyote > 0) {
			vy = -188;
			ground = false;
			coyote = buffer = 0;
			effect("jump");
		}
		buffer -= dt;
		coyote -= dt;
		vx += Math.max(-7, Math.min(7, dir * 80 - vx));
		if (dash > 0) {
			dash -= dt;
			vx = facing * 182;
			vy = 0;
		} else vy = Math.min(240, vy + 430 * dt);
		x = Math.max(5, Math.min(704, x + vx * dt));
		const lastY = y;
		y += vy * dt;
		ground = false;
		for (const [i, [left, width, top]] of ledges.entries()) {
			if (x + 3 < left || x - 3 > left + width) continue;
			if (lastY <= top && y >= top && vy >= 0) {
				y = top;
				vy = 0;
				ground = true;
				if (dash <= 0) spent = false;
				if (i === 3 || i === 5) checkpoint = i;
			}
			if (i > 0 && !collected.has(i) && Math.abs(x - left - 19) < 10 && Math.abs(y - 8 - (top - 16)) < 14) {
				collected.add(i);
				effect("dock");
			}
		}
		if (
			y > 141 ||
			spikes.some(
				(sx, i) => Math.abs(x - sx) < 8 && y > ledges[2 * i + 2][2] - 8 && y < ledges[2 * i + 2][2] + 13,
			)
		) {
			falls++;
			effect("reset");
			spawn();
		}
		if (x >= gate && ground) {
			finished = true;
			held.clear();
			effect("complete");
		}
	}
	function tick(seconds) {
		remaining += Math.min(seconds, 0.06);
		while (remaining >= dt && !finished) {
			update();
			remaining -= dt;
		}
	}
	function paint(c) {
		c.save();
		c.translate(-93, -58);
		c.beginPath();
		c.rect(0, 0, 186, 124);
		c.clip();
		const cam = Math.round(Math.max(0, Math.min(x - 58, 526)));
		const box = (x, y, w, h, color) => {
			c.fillStyle = color;
			c.fillRect(Math.round(x), Math.round(y), w, h);
		};
		const night = "#242036",
			brick = "#51405a",
			gold = "#ffcb63";
		box(0, 0, 186, 124, "#e68469");
		for (let i = 0; i < 7; i++)
			box(0, i * 11, 186, 11, ["#765780", "#925e81", "#b26a7d", "#cf7872", "#e98a66", "#f79c62", "#ffb267"][i]);
		for (let j = -16; j <= 16; j++) {
			let r = Math.round(Math.sqrt(256 - j * j));
			box(139 - cam * 0.05 - r, 36 + j, r * 2, 1, "#ffe7a2");
		}
		for (let j = 0; j < 13; j++)
			box(((j * 73 + 190 - cam * 0.19) % 225) - 15, 12 + j * 4, 18 + (j % 4) * 6, 2, "#ffe7a252");
		for (let i = 0; i < 190; i += 3) {
			const d = i + cam * 0.24;
			box(i, 65 + 10 * Math.sin(d / 19) + 5 * Math.cos(d / 5), 3, 80, "#ad5a61");
		}
		for (let j = 0; j < 16; j++) {
			const px = j * 33 - Math.round(cam * 0.54),
				py = 46 + ((j * 17) % 28);
			box(px, py, 13, 80, "#734559");
			box(px - 2, py, 17, 4, "#734559");
			for (let k = 0; k < 3; k++) box(px + k * 5, py - 4, 3, 4, "#734559");
			box(px + 4, py + 8, 4, 11, "#dd8764");
		}
		box(0, 114, 186, 10, "#ec5035");
		for (let i = 0; i < 186; i += 6) box(i, 113 + 2 * Math.sin(time * 4 + i), 6, 4, gold);
		c.translate(-cam, 0);
		for (const [i, [left, width, top]] of ledges.entries()) {
			box(left, top, width, 60, night);
			box(left, top, width, 3, gold);
			box(left, top + 3, width, 4, "#a95343");
			for (let k = 1; k < width - 9; k += 12) {
				box(left + k, top + 8, 10, 5, brick);
				box(left + k + 3, top + 15, 7, 3, "#372c45");
			}
			if (i && !collected.has(i)) {
				const fx = left + 19,
					fy = top - 16 + Math.sin(time * 4 + i) * 2;
				box(fx - 3, fy - 3, 7, 7, "#fb5627");
				box(fx - 1, fy - 6, 3, 9, gold);
				box(fx, fy - 1, 2, 3, "#fffbe3");
			}
		}
		spikes.forEach((sx, i) => {
			for (const dx of [-4, 4])
				for (let k = 0; k < 4; k++) box(sx + dx - k, ledges[2 * i + 2][2] - 8 + 2 * k, 2 * k + 1, 2, "#fff3cd");
		});
		box(gate - 5, 65, 21, 31, night);
		box(gate - 8, 62, 27, 5, brick);
		box(gate - 2, 69, 15, 27, "#64dbc0");
		box(gate, 71, 11, 25, "#b8ffdf");
		c.translate(Math.round(x), Math.round(y));
		c.scale(facing, 1);
		const stride = ground && Math.abs(vx) > 5 ? Math.round(Math.sin(time * 20) * 2) : 0;
		if (dash > 0) box(-19, -10, 19, 6, "#fbed9e88");
		box(-4, -15, 9, 9, night);
		box(-3, -7, 7, 5, night);
		box(-3 - stride, -3, 3, 3, night);
		box(1 + stride, -3, 3, 3, night);
		box(0, -12, 5, 3, "#fff3cd");
		box(-5, -8, 10, 2, "#ff5622");
		box(-10, -9, 6, 2, "#ff5622");
		box(-13, -10 + Math.sin(time * 9), 4, 2, gold);
		c.restore();
	}
	return {
		input,
		release: (id) => held.delete(id),
		stop: () => {
			held.clear();
			buffer = 0;
		},
		tick,
		paint,
		reset,
		get finished() {
			return finished;
		},
		get score() {
			return `Ember Run · ${collected.size}/6`;
		},
		get status() {
			return this.score + " · " + falls + " falls" + (finished ? " · Gate reached!" : "");
		},
	};
}
