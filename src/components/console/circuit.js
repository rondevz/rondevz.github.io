import { createEmberRun } from "./ember.js";
import { titles, paintCartridge } from "./cartridges.js";
function mountConsole(hero) {
	const canvas = hero.querySelector("canvas"),
		c = canvas.getContext("2d");
	const view = hero.querySelector("#console-view");
	let menuIndex = -1;
	const runner = createEmberRun(effect);
	const pixels = document.createElement("canvas");
	pixels.width = 186;
	pixels.height = 124;
	const scene = pixels.getContext("2d");
	scene.translate(93, 58);
	let game = 0,
		choice = 0,
		exchange = 0,
		selecting = false,
		animating = false,
		exchangeFrame,
		returnView;
	let runFrame,
		lastTick = 0,
		visible = true;
	const heldPointers = new Set();
	const reduced = matchMedia("(prefers-reduced-motion: reduce)");
	function syncRun() {
		cancelAnimationFrame(runFrame);
		runner.stop();
		lastTick = 0;
		if (game === 1 && !selecting && menuIndex < 0 && visible && !runner.finished)
			runFrame = requestAnimationFrame(run);
	}
	function run(now) {
		const previous = runner.status;
		runner.tick(lastTick ? (now - lastTick) / 1000 : 0);
		lastTick = now;
		if (previous !== runner.status) announce();
		if (drag) draw();
		else {
			c.setTransform(screenPlane);
			paintGame();
			c.resetTransform();
		}
		if (!runner.finished) runFrame = requestAnimationFrame(run);
	}
	const observer = new IntersectionObserver(([entry]) => {
		visible = entry.isIntersecting;
		syncRun();
	});
	observer.observe(canvas);
	function restart() {
		if (game === 0) loadStage(level, "reset");
		else {
			runner.reset();
			effect("reset");
			syncRun();
			announce();
			draw();
		}
	}
	function swap(target) {
		if (animating) return;
		runner.stop();
		if (!selecting) {
			cancelAnimationFrame(frame);
			cancelAnimationFrame(snapFrame);
			returnView = { tilt, turn, split: Number(open) };
			selecting = true;
			choice = 1 - game;
		} else {
			game = target;
			canvas.ariaLabel =
				titles[game] +
				". Select or C changes cartridges. Enter pauses. " +
				(game ? "Move with arrow keys, X jumps and Z dashes." : "Arrow keys move. X confirms.");
		}
		menuIndex = -1;
		syncRun();
		animating = true;
		effect("insert");
		const start = performance.now(),
			from = exchange;
		function animate(now) {
			const t = reduced.matches ? 1 : Math.min(1, Math.max(0, (now - start) / 640));
			exchange = from + (1 - 2 * from) * t * t * (3 - 2 * t);
			const angle = Math.min(1, exchange * 2);
			tilt = returnView.tilt * (1 - angle) - 0.61 * angle;
			turn = returnView.turn * (1 - angle);
			split = returnView.split * (1 - angle);
			if (t < 1) exchangeFrame = requestAnimationFrame(animate);
			else {
				animating = false;
				selecting = exchange === 1;
				if (!selecting) {
					effect("start");
					syncRun();
				}
				announce();
			}
			draw();
		}
		animate(start);
	}

	const ink = "#20221e",
		paper = "#ffedbd";
	const initialView = { tilt: 0.47, turn: 0 };
	let { tilt, turn } = initialView;
	let split = 0,
		open = false,
		frame,
		drag;

	const get = (id) => hero.querySelector("#" + id);
	const stages = [
		[".......", "..##...", ".@.$.o.", "....#..", "......."],
		["....#..", "..$..o.", ".#..#..", "..$..o.", "..@...."],
		["...o...", ".#...#.", "..$.$..", "...@...", ".#.o.#."],
	].map((rows) => rows.join(""));
	let level, player, batteries, moves, won, screenPlane, buttonPlane, pressed, releaseTimer;

	// Short synthesized effects. Create the audio graph only after a player gesture.
	let context,
		output,
		soundEnabled = true;
	const effects = {
		jump: [[270, 740, 0.14]],
		dash: [[720, 100, 0.09]],
		insert: [
			[180, 70, 0.085],
			[320, 132, 0.075, 0.09],
		],
		start: [[320, 810, 0.115]],
		walk: [[260, 125, 0.035]],
		push: [
			[160, 65, 0.095],
			[440, 210, 0.03, 0.025],
		],
		dock: [
			[300, 620, 0.06],
			[930, 920, 0.16, 0.055],
		],
		powered: [
			[350, 700, 0.085],
			[920, 930, 0.24, 0.075],
		],
		complete: [
			[240, 960, 0.16],
			[1250, 1240, 0.34, 0.145],
			[1880, 1860, 0.25, 0.19],
		],

		reset: [[620, 170, 0.13]],
	};
	function silence() {
		output?.disconnect();
		output = undefined;
	}
	function effect(name) {
		if (!soundEnabled || !window.AudioContext) return;
		try {
			context ??= new AudioContext();
			if (context.state !== "running") context.resume().catch(() => {});
			if (!output) {
				output = context.createGain();
				output.gain.value = 0.12;
				output.connect(context.destination);
			}
			const now = context.currentTime;
			for (const [from, to, duration, delay = 0] of effects[name]) {
				const osc = context.createOscillator(),
					env = context.createGain();
				const t = now + delay;
				osc.type = from < 200 ? "triangle" : "square";
				osc.frequency.setValueAtTime(from, t);
				osc.frequency.exponentialRampToValueAtTime(to, t + duration);
				env.gain.setValueAtTime(0, t);
				env.gain.linearRampToValueAtTime(from < 200 ? 0.85 : 0.28, t + 0.004);
				env.gain.exponentialRampToValueAtTime(0.0001, t + duration);
				osc.connect(env).connect(output);
				osc.start(t);
				osc.stop(t + duration);
			}
		} catch {
			soundEnabled = false;
		}
	}
	function loadStage(index, cue = "start") {
		level = index;
		player = stages[level].indexOf("@");
		batteries = Array.from(stages[level].matchAll(/\$/g), (m) => m.index);
		moves = 0;
		silence();
		if (cue) effect(cue);
		refresh();
	}
	function refresh() {
		won = batteries.every((i) => stages[level][i] === "o");
		announce();
		draw();
	}
	function score() {
		return `Circuit ${level + 1}/${stages.length} · ${moves} ${moves === 1 ? "move" : "moves"}`;
	}
	function announce() {
		if (selecting) {
			get("status").textContent = "Select cartridge: " + titles[choice];
			return;
		}
		if (game && menuIndex < 0) {
			get("status").textContent = runner.status;
			return;
		}
		get("status").textContent =
			menuIndex >= 0
				? `Menu, ${options[menuIndex].label()}, ${menuIndex + 1} of ${options.length}`
				: score() + (won ? (level === stages.length - 1 ? " · All powered!" : " · Powered!") : "");
	}
	function step(delta) {
		if (won) return;
		function free(i, from) {
			return i >= 0 && i < 35 && Math.abs((i % 7) - (from % 7)) <= 1 && stages[level][i] !== "#";
		}
		const target = player + delta;
		if (!free(target, player)) return;
		const crate = batteries.indexOf(target);
		if (crate !== -1 && (!free(target + delta, target) || batteries.includes(target + delta))) return;
		moves++;
		if (crate !== -1) batteries[crate] += delta;
		player = target;
		refresh();
		if (won) effect(level === stages.length - 1 ? "complete" : "powered");
		else if (crate === -1) effect("walk");
		else effect(stages[level][target + delta] === "o" ? "dock" : "push");
	}
	function advance() {
		if (won) {
			loadStage((level + 1) % stages.length);
			canvas.focus({ preventScroll: true });
		}
	}

	const options = [
		{ label: () => "Restart", run: restart },
		{ label: () => (open ? "Assemble" : "Take Apart"), run: () => separate(!open) },
		{
			label: () => "Reset View",
			run: () => {
				cancelAnimationFrame(snapFrame);
				({ turn, tilt } = initialView);
				separate(false);
				if (view.matches(":popover-open")) toggleZoom();
			},
		},
		{ label: () => (view.matches(":popover-open") ? "Zoom Out" : "Zoom"), run: toggleZoom },
		{ label: () => "Change Cartridge", run: () => swap() },
	];
	function setMenu(index) {
		menuIndex = index;
		syncRun();
		announce();
		draw();
	}
	function selectOption(index) {
		menuIndex = -1;
		options[index].run();
		syncRun();
		announce();
		draw();
	}
	function handleKeys(e) {
		if (e.ctrlKey || e.metaKey || e.altKey) return;
		const key = e.key.toLowerCase();
		const button = { z: "B", k: "B", x: "A", l: "A", enter: "Start", " ": "A", c: "Select" }[key];
		if (e.target !== canvas) {
			if (e.target !== document.body || !button || key === " ") return;
			const bounds = canvas.getBoundingClientRect();
			if (bounds.bottom <= 0 || bounds.top >= window.innerHeight) return;
			canvas.focus({ preventScroll: true });
		}
		const dir = { arrowleft: -1, a: -1, arrowright: 1, d: 1, arrowup: -7, w: -7, arrowdown: 7, s: 7 }[key];
		if (dir || button) {
			if (!e.repeat || (!game && !selecting && dir)) press(dir || button, key);
		} else if (key === "escape" && selecting) {
			swap(game);
		} else if (key === "escape" && menuIndex >= 0) setMenu(-1);
		else if (key === "m" && !e.repeat) {
			soundEnabled = !soundEnabled;
			if (!soundEnabled) silence();
		} else if (key === "r" && menuIndex < 0 && !selecting) restart();
		else return;
		e.preventDefault();
	}
	function releaseKey(e) {
		runner.release(e.key.toLowerCase());
	}
	function pauseRunner() {
		runner.stop();
		if (game && !selecting && menuIndex < 0 && !runner.finished) setMenu(0);
	}
	document.addEventListener("keydown", handleKeys);
	document.addEventListener("keyup", releaseKey);
	window.addEventListener("blur", pauseRunner);
	canvas.onblur = pauseRunner;
	function rect(x, y, w, h, r, fill, stroke, line = 1) {
		c.beginPath();
		c.roundRect(x, y, w, h, r);
		c.fillStyle = fill;
		c.fill();
		if (stroke) {
			c.strokeStyle = stroke;
			c.lineWidth = line;
			c.stroke();
		}
	}
	function dot(x, y, r, color) {
		rect(x - r, y - r, 2 * r, 2 * r, r, color);
	}
	function text(label, x, y, size, color) {
		c.fillStyle = color;
		c.font = "bold " + size + "px monospace";
		c.textAlign = "center";
		c.fillText(label, x, y);
	}
	function paintGame() {
		rect(-93, -80, 186, 146, 6, paper);
		c.save();
		c.clip();

		text(selecting ? "SELECT CART" : menuIndex >= 0 ? "PAUSED" : game ? runner.score : score(), -10, -65, 11, ink);
		for (const offset of [-4, 0, 4]) rect(68, -70 + offset, 14, 2, 1, ink);
		if (selecting) {
			text(titles[choice], 0, -10, 19, ink);
			text("A  /  INSERT", 0, 21, 13, ink);
		} else if (menuIndex >= 0) {
			options.forEach((option, i) => {
				const y = -58 + i * 24,
					active = i === menuIndex;
				rect(-83, y, 166, 22, 4, active ? ink : "#f2dca6");
				text(option.label(), 0, y + 16, 14, active ? paper : ink);
				if (active) text("›", -69, y + 16, 18, "#ff7935");
			});
		} else if (game) {
			runner.paint(scene);
			c.imageSmoothingEnabled = false;
			c.drawImage(pixels, -93, -58);
			if (runner.finished) {
				rect(-86, -29, 172, 55, 6, ink);
				text("GATE REACHED", 0, -6, 17, paper);
				text("A  /  RUN AGAIN", 0, 13, 11, "#ff9659");
			}
		} else {
			for (let i = 0; i < 35; i++) {
				const x = -80 + 23 * (i % 7),
					y = -59 + 23 * Math.floor(i / 7);
				const tile = stages[level][i];
				rect(x, y, 22, 22, 2, tile === "#" ? ink : "#f2dca6");
				if (tile === "#") rect(x + 3, y + 3, 16, 3, 1, "#615943");
				if (tile === "o")
					for (let j = 0; j < 8; j++)
						dot(
							x + 11 + 8 * Math.cos((j * Math.PI) / 4),
							y + 11 + 8 * Math.sin((j * Math.PI) / 4),
							1.55,
							ink,
						);
				if (batteries.includes(i)) {
					rect(x + 2, y + 3, 18, 18, 3, ink);
					rect(x + 3, y + 2, 16, 16, 2, tile === "o" ? "#31846b" : "#ff6123", ink);
					text(tile === "o" ? "✓" : "+", x + 11, y + 15, 15, tile === "o" ? "white" : ink);
				}
				if (player === i) {
					rect(x + 3, y + 5, 16, 14, 4, ink);
					rect(x + 7, y + 8, 3, 5, 1, paper);
					rect(x + 13, y + 8, 3, 5, 1, paper);
					rect(x + 9, y + 1, 4, 5, 1, ink);
				}
			}
			if (won) {
				rect(-86, -25, 172, 44, 5, ink);
				text(level === stages.length - 1 ? "ALL POWERED!" : "POWERED!", 0, -6, 16, paper);
				text(level === stages.length - 1 ? "A  /  PLAY AGAIN" : "A  /  NEXT LEVEL", 0, 10, 10, "#ff9659");
			}
		}
		c.restore();
	}
	// Orthographic projection of local XY faces at depth z, rotated around X and Z.
	function draw() {
		c.resetTransform();
		c.clearRect(0, 0, 1200, 960);
		const cos = Math.cos(turn),
			sin = Math.sin(turn),
			ct = Math.cos(tilt),
			st = Math.sin(tilt);
		const extent = 109 * ct + (32 + 90 * split) * st;
		const scale = Math.min(
			2.96 - 0.21 * split - 0.97 * exchange,
			465 / (194 * Math.abs(sin) + extent * Math.abs(cos)),
			585 / (194 * Math.abs(cos) + extent * Math.abs(sin)),
		);
		function plane(z) {
			c.setTransform(
				scale * cos,
				scale * sin,
				-scale * sin * ct,
				scale * cos * ct,
				600 + scale * sin * st * z,
				canvas.height / 2 + exchange * 210 - scale * cos * st * z,
			);
		}
		function box(z, x, y, w, h, r, d, side, face, edge) {
			for (let i = d; i > 0; i--) {
				plane(z - i);
				rect(x, y, w, h, r, side);
			}
			plane(z);
			rect(x, y, w, h, r, face, edge, 1.4);
		}
		plane(-62 - 80 * split);
		const shadow = c.createRadialGradient(0, 0, 12, 0, 0, 203);
		shadow.addColorStop(0, "#39250740");
		shadow.addColorStop(1, "#39250700");
		c.scale(1.18, 0.6);
		rect(-212, -205, 424, 410, 0, shadow);
		let z = -7 - 90 * split;
		box(z, -193, -108, 386, 216, 31, 21, "#918b79", "#e5dfc9", "#655f52");
		rect(-173, -92, 346, 184, 20, "#b7af98");
		for (const x of [-162, 162])
			for (const y of [-78, 78]) {
				dot(x, y, 7, paper);
				dot(x, y, 3, ink);
			}
		rect(-77, -58, 154, 116, 7, ink);
		text("RP   /   01", 0, 3, 14, paper);
		box(0, -182, -99, 364, 198, 25, 6, "#181c17", "#364837", "#23271f");
		for (let i = 0; i < 9; i++) {
			c.beginPath();
			c.moveTo(-161, 65 - i * 7);
			c.lineTo(-93, 65 - i * 7);
			c.lineTo(-45, 17 - i * 7);
			c.lineTo(104, 17 - i * 7);
			c.lineTo(145, 58 - i * 7);
			c.strokeStyle = "#b49957";
			c.lineWidth = 2;
			c.stroke();
			dot(-161, 65 - i * 7, 2, paper);
		}
		for (let i = -6; i < 7; i++) rect(i * 9, -86, 5, 18, 1, "#dcb360");
		box(4, -42, -43, 84, 86, 5, 4, "#131513", "#232521", "#bbb7a4");
		text("RONDEVZ", 0, 3, 10, paper);
		for (const x of [-137, 137])
			for (const y of [-49, 48]) {
				dot(x, y, 22, ink);
				dot(x, y, 14, "#bdac7e");
			}
		z = 23 + 90 * split;
		box(z, -194, -109, 388, 218, 32, 22, "#aa350f", "#ff6025", "#ff9659");
		// The top edge lies in the XZ plane. Its slot becomes visible when tilted forward.
		if (st < 0) {
			c.save();
			plane(0);
			c.translate(0, -109);
			c.scale(1, -st / ct);
			rect(-76, -20, 152, 17, 4, "#742710");
			rect(-72, -18, 144, 13, 3, ink);
			if (exchange <= 0.55) rect(-66, -16, 132, 8, 2, game ? "#ffb640" : "#63c3ac");
			c.restore();
		}
		rect(-105, -92, 210, 184, 16, "#b13a12");
		box(z + 3, -104, -93, 208, 182, 15, 3, "#77331b", ink, "#373933");
		screenPlane = c.getTransform();
		paintGame();
		text("R O N D E V Z", 0, 80, 7, "#ebe4ce");
		plane(z);
		dot(-149, -3, 36, "#db4717");
		for (let h = 1; h <= 9; h++) {
			plane(z + h);
			let color = h === 9 ? "#30312c" : "#151611";
			rect(-159, -33, 20, 60, 4, color);
			rect(-179, -13, 60, 20, 4, color);
		}
		buttonPlane = c.getTransform();
		dot(-149, -3, 6, ink);
		for (const [dir, dx, dy] of [
			[1, 22, 0],
			[-1, -22, 0],
			[7, 0, 22],
			[-7, 0, -22],
		])
			dot(-149 + dx, -3 + dy, 3, pressed === dir ? "#ff7233" : "#c3bda8");
		for (const [x, y, l] of [
			[132, 9, "B"],
			[164, -19, "A"],
		]) {
			plane(z);
			dot(x, y, 19, "#d04517");
			box(z + 9, x - 16, y - 16, 32, 32, 16, 8, "#131410", pressed === l ? "#b64013" : "#30312d", "#45453f");
			text(l, x, y + 4, 12, paper);
		}
		plane(z);
		for (let i = 0; i < 5; i++) rect(125 + i * 9, 53 - i * 3, 4, 17, 2, ink);
		for (const x of [-171, -145]) box(z + 3, x, 59, 20, 7, 3, 3, "#6a2a16", ink);
		text("SELECT", -162, 77, 6, ink);
		text("START", -134, 77, 6, ink);
		plane(z);
		dot(145, -70, 4, "#ffeaa5");
		text("ON", 160, -67, 8, ink);
		if (exchange > 0) {
			c.resetTransform();
			const lift = Math.max(0, (exchange - 0.5) / 0.5);
			const spread = Math.max(0, (exchange - 0.76) / 0.24);
			if (spread > 0) {
				c.save();
				c.globalAlpha = spread;
				paintCartridge(c, 1 - game, 600 + (game ? -238 : 238), 227, 2.6, choice !== game);
				c.restore();
			}
			if (lift > 0) {
				c.save();
				c.beginPath();
				c.rect(0, 0, 1200, 480 + exchange * 210 - scale * (109 * ct + 11 * st));
				c.clip();
				paintCartridge(
					c,
					game,
					600 + (game ? 238 : -238) * spread,
					(480 + exchange * 210 - scale * (109 * ct + 11 * st) + 125) * (1 - lift) + 227 * lift,
					1.95 + 0.65 * lift,
					choice === game && spread > 0.8,
				);
				c.restore();
			}
		}
	}
	let snapFrame;
	function rotate(dx, dy) {
		turn = Math.max(-0.48, Math.min(0.48, turn + dx * 0.0035));
		tilt = Math.max(-0.65, Math.min(0.94, tilt + dy * 0.005));
		draw();
	}
	// Align each axis independently so a deliberate tilt survives horizontal centering.
	function settleView() {
		const from = { turn, tilt };
		const targetTurn = Math.abs(turn - initialView.turn) < 0.1 ? initialView.turn : turn;
		const targetTilt = Math.abs(tilt - initialView.tilt) < 0.12 ? initialView.tilt : tilt;
		if (targetTurn === turn && targetTilt === tilt) return;
		const start = performance.now();
		function settle(now) {
			const t = reduced.matches ? 1 : Math.min(1, Math.max(0, (now - start) / 150));
			const remaining = (1 - t) ** 3;
			turn = targetTurn + (from.turn - targetTurn) * remaining;
			tilt = targetTilt + (from.tilt - targetTilt) * remaining;
			draw();
			if (t < 1) snapFrame = requestAnimationFrame(settle);
		}
		settle(start);
	}
	function separate(value) {
		open = value;

		cancelAnimationFrame(frame);
		const start = performance.now(),
			from = split;
		function tick(now) {
			let t = Math.min(1, (now - start) / 440);
			split = from + (Number(open) - from) * (1 - (1 - t) ** 3);
			draw();
			if (t < 1) frame = requestAnimationFrame(tick);
		}
		if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
			split = Number(open);
			draw();
		} else frame = requestAnimationFrame(tick);
	}

	// Use the same face transforms for drawing and picking, even when the shell is tilted.
	function pick(e) {
		const bounds = canvas.getBoundingClientRect();
		const point = new DOMPoint(
			((e.clientX - bounds.left) * canvas.width) / bounds.width,
			((e.clientY - bounds.top) * canvas.height) / bounds.height,
		);
		if (selecting && Math.abs(point.y - 227) < 180 && Math.abs(Math.abs(point.x - 600) - 238) < 215)
			return point.x < 600 ? "cart0" : "cart1";
		const { x, y } = point.matrixTransform(buttonPlane.inverse());
		if (y > 45 && y < 88 && x > -188 && x < -113) return x < -148 ? "Select" : "Start";
		const dx = x + 149,
			dy = y + 3;
		if (Math.max(Math.abs(dx), Math.abs(dy)) <= 45 && Math.hypot(dx, dy) > 5)
			return Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) : 7 * Math.sign(dy);
		if (Math.hypot(x - 132, y - 9) < 22) return "B";
		if (Math.hypot(x - 164, y + 19) < 22) return "A";
		const screen = point.matrixTransform(screenPlane.inverse());
		if (Math.abs(screen.x) <= 93 && screen.y >= -80 && screen.y <= 66) {
			if (screen.y < -58) return "Start";
			if (selecting) return "A";
			if (menuIndex >= 0) return "option" + Math.min(options.length - 1, Math.floor((screen.y + 58) / 24));
			if (game || won) return "A";
			const col = Math.floor((screen.x + 80) / 23),
				row = Math.floor((screen.y + 59) / 23);
			const u = col - (player % 7),
				v = row - Math.floor(player / 7);
			if (col >= 0 && col < 7 && row >= 0 && row < 5 && Math.abs(u) + Math.abs(v) === 1) return u + v * 7;
		}
		return null;
	}
	function press(control, id) {
		if (control === null || animating) return;
		if (selecting) {
			if (control === "cart0" || control === "cart1") {
				choice = Number(control.at(-1));
				swap(choice);
			} else if (control === "A" || control === "Start") swap(choice);
			else if (control === "B" || control === "Select") swap(game);
			else {
				choice = 1 - choice;
				announce();
				draw();
			}
			return;
		}
		if (control === "Select") {
			swap();
			return;
		}
		pressed = control;
		clearTimeout(releaseTimer);
		if (control === "Start" || (control === "B" && (!game || menuIndex >= 0))) setMenu(menuIndex < 0 ? 0 : -1);
		else if (menuIndex >= 0) {
			if (control === "A") selectOption(menuIndex);
			else if (typeof control === "string") selectOption(Number(control.slice(6)));
			else setMenu((menuIndex + Math.sign(control) + options.length) % options.length);
		} else if (game) {
			if (runner.finished && control === "A") restart();
			else runner.input(id, control);
		} else if (control === "A") advance();
		else step(control);
		draw();
		releaseTimer = setTimeout(() => {
			pressed = null;
			draw();
		}, 120);
	}
	canvas.onpointerdown = (e) => {
		if (e.button !== 0 || animating) return;
		const control = pick(e);
		if (
			game &&
			!selecting &&
			menuIndex < 0 &&
			(typeof control === "number" || control === "A" || control === "B")
		) {
			canvas.setPointerCapture(e.pointerId);
			canvas.focus({ preventScroll: true });
			heldPointers.add(e.pointerId);
			press(control, e.pointerId);
			return;
		}
		if (!e.isPrimary) return;
		cancelAnimationFrame(snapFrame);
		canvas.setPointerCapture(e.pointerId);
		canvas.focus({ preventScroll: true });
		drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
	};
	canvas.onpointermove = (e) => {
		if (heldPointers.has(e.pointerId) || selecting || animating) return;
		if (!drag) {
			canvas.style.cursor = pick(e) === null ? "grab" : "pointer";
			return;
		}
		if (drag.id !== e.pointerId) return;
		const dx = e.clientX - drag.x,
			dy = e.clientY - drag.y;
		if (!drag.moved && Math.hypot(dx, dy) < 6) return;
		drag.moved = true;
		canvas.style.cursor = "grabbing";
		rotate(dx, dy);
		drag.x = e.clientX;
		drag.y = e.clientY;
	};
	canvas.onpointerup = (e) => {
		if (drag?.id !== e.pointerId) return;
		if (!drag.moved) press(pick(e));
		else if (!selecting && !animating) settleView();
		drag = null;
		canvas.style.cursor = pick(e) === null ? "grab" : "pointer";
	};
	canvas.onlostpointercapture = (e) => {
		heldPointers.delete(e.pointerId);
		runner.release(e.pointerId);
		if (drag?.id === e.pointerId) drag = null;
	};
	view.ontoggle = () => {
		if (!view.matches(":popover-open")) view.removeAttribute("popover");
	};
	function toggleZoom() {
		if (view.matches(":popover-open")) {
			view.hidePopover();
			view.removeAttribute("popover");
		} else {
			view.setAttribute("popover", "auto");
			view.showPopover();
		}
		canvas.focus({ preventScroll: true });
	}
	loadStage(0, null);

	return () => {
		observer.disconnect();
		cancelAnimationFrame(snapFrame);
		cancelAnimationFrame(runFrame);
		cancelAnimationFrame(exchangeFrame);
		document.removeEventListener("keyup", releaseKey);
		window.removeEventListener("blur", pauseRunner);
		cancelAnimationFrame(frame);
		clearTimeout(releaseTimer);
		document.removeEventListener("keydown", handleKeys);
		context?.close();
	};
}
class CircuitConsole extends HTMLElement {
	connectedCallback() {
		this.cleanup = mountConsole(this);
	}
	disconnectedCallback() {
		this.cleanup?.();
	}
}
customElements.define("circuit-console", CircuitConsole);
