export const titles = ["Circuit Shift", "Ember Run"];
export function paintCartridge(c, index, x, y, scale, selected) {
	c.save();
	c.translate(x, y);
	c.scale(scale, scale);
	function box(x, y, w, h, color, r = 0) {
		c.fillStyle = color;
		c.beginPath();
		c.roundRect(x, y, w, h, r);
		c.fill();
	}
	const dark = "#23242a",
		light = "#fff0c8";
	if (selected) box(-81, -67, 162, 140, "#ff6025", 12);
	box(-75, -59, 150, 122, "#151517", 8);
	box(-75, -61, 150, 117, "#424044", 8);
	box(-70, -57, 140, 110, "#565459", 5);
	for (let k = 0; k < 4; k++) box(-66, -52 + k * 4, 132, 2, dark);
	box(-62, -33, 124, 78, dark, 4);
	box(-60, -31, 120, 49, index ? "#ee7954" : "#63c3ac", 3);
	if (index) {
		box(16, -26, 26, 26, "#ffdc86", 13);
		for (let i = 0; i < 12; i++) box(-60 + 10 * i, 2 + 6 * Math.sin(i * 2), 10, 16, "#a24657");
		for (let i = 0; i < 6; i++) box(-27 - i * 4, -24 + i * 6, 6 + i * 7, 7, i < 4 ? "#ffb640" : "#ff7626");
		box(-31, 0, 12, 14, "#fff2bd");
		box(14, -6, 9, 23, dark);
		box(10, -8, 17, 4, dark);
	} else {
		for (let i = 0; i < 4; i++) {
			box(-60, -24 + 9 * i, 120, 3, "#327a70");
			box(-49 + i * 26, -26 + i * 9, 7, 7, light);
		}
		box(-16, -25, 32, 34, dark, 4);
		box(-13, -22, 26, 26, "#ff702e", 2);
		box(-8, -11, 16, 4, dark);
		box(-2, -17, 4, 16, dark);
	}
	box(-60, 16, 120, 27, dark);
	c.textAlign = "center";
	c.fillStyle = light;
	c.font = "bold 14px monospace";
	c.fillText(titles[index].toUpperCase(), 0, 34);
	for (let j = 0; j < 14; j++) box(-40 + j * 6, 51, 4, 7, "#edb864");
	c.restore();
}
