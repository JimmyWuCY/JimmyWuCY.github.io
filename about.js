/* 「關於我」的像素圖：角色、掌機（螢幕裡的角色會走路）、黑膠、興趣圖示。角色圖在 site.js */
const pen = (c) => { const g = c.getContext("2d"); return (x, y, w, h, color) => { g.fillStyle = color; g.fillRect(x, y, w, h); }; };
const draw = (p, rows, colors, ox = 0, oy = 0) => rows.forEach((row, y) => [...row].forEach((ch, x) => { if (colors[ch]) p(x + ox, y + oy, 1, 1, colors[ch]); }));

/* 掌機螢幕只有四階綠：把角色的顏色依亮度換成其中一階 */
const LCD = ["#23372b", "#4d6a43", "#8ba562", "#c9d79c"];
const luma = (hex) => { const n = parseInt(hex.slice(1), 16); return (n >> 16) * 0.3 + (n >> 8 & 255) * 0.59 + (n & 255) * 0.11; };
const LCD_COLORS = Object.fromEntries(Object.entries(LOOK.colors).map(([k, c]) => [k, LCD[luma(c) < 60 ? 0 : luma(c) < 135 ? 1 : luma(c) < 205 ? 2 : 3]]));

function toy(p, t) {
  const shell = "#d9ccb4", light = "#f3e4c8", dark = "#9c8b7c", ink = "#2b2030";
  p(2, 0, 52, 84, shell); p(0, 2, 56, 78, shell); p(4, 1, 48, 1, light); p(1, 4, 1, 72, light); p(54, 4, 2, 74, dark); p(4, 82, 48, 2, dark);
  p(5, 6, 46, 40, ink);                          // 螢幕外框
  p(8, 9, 40, 34, LCD[3]);                       // 螢幕
  /* 遠景、地面往左捲，角色原地走 */
  for (let i = 0; i < 3; i++) { const x = (i * 22 - t + 660) % 66 - 12; for (let k = 0; k < 9; k++) if (x + k >= 0 && x + k < 40) p(8 + x + k, 34 - (k < 5 ? k : 8 - k), 1, 5 + (k < 5 ? k : 8 - k), LCD[2]); }
  p(8, 39, 40, 4, LCD[1]);
  for (let i = 0; i < 7; i++) { const x = (i * 8 - t * 2 + 560) % 56 - 8; if (x >= 0 && x < 39) p(8 + x, 41, 2, 1, LCD[3]); }
  /* 先描一圈深色邊，淺色的臉和衣服才不會融進螢幕底色 */
  const me = [...LOOK.body, ...LEGS[t % 2]], edge = Object.fromEntries(Object.keys(LOOK.colors).map((k) => [k, LCD[0]]));
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) draw(p, me, edge, 16 + dx, 14 - t % 2 + dy);
  draw(p, me, LCD_COLORS, 16, 14 - t % 2);
  p(7, 58, 14, 4, ink); p(12, 53, 4, 14, ink);   // 方向鍵
  p(38, 58, 6, 6, "#e2733d"); p(46, 53, 6, 6, "#e2733d"); p(38, 63, 6, 1, "#a44d28"); p(46, 58, 6, 1, "#a44d28");
  p(18, 73, 7, 2, dark); p(28, 73, 7, 2, dark);
  for (let i = 0; i < 4; i++) p(41 + i * 3, 73, 1, 6, dark);
}

function disc(p, t) {
  const R = 22.5, a = t * Math.PI / 6;
  for (let y = 0; y < 46; y++) for (let x = 0; x < 46; x++) {
    const dx = x - 22.5, dy = y - 22.5, r = Math.hypot(dx, dy);
    if (r > R) continue;
    const turn = Math.atan2(dy, dx) - a, shine = Math.abs(Math.sin(turn)) < 0.22;
    let c = Math.round(r) % 4 === 0 ? "#2b2030" : "#140d18";
    if (r > 8 && r < 21 && shine) c = Math.round(r) % 4 === 0 ? "#5a4a62" : "#3d3045";
    if (r <= 7.6) c = Math.sin(turn) > 0.35 && r > 3.5 ? "#f2c14e" : "#e2733d";
    if (r <= 1.2) c = "#f3e4c8";
    p(x, y, 1, 1, c);
  }
}

const ICON = {
  coffee: ["............", ".wwwwwwwwww.", "..wkkkkkkw..", "...wkkkkw...", "....wwww....", ".....kk.....", "...tttttt...", "..t......tt.", "..t.kkkk.t.t", "..tkkkkkktt.", "..tkkkkkkt..", "...tttttt..."],
  gym: ["............", "............", "..rr....rr..", ".rrr....rrr.", ".rrr....rrr.", "drrrwwwwrrrd", "drrrwwwwrrrd", ".rrr....rrr.", ".rrr....rrr.", "..rr....rr..", "............", "............"],
  /* 皮古蒙：全身紅色的刺，黃色的臉，咧嘴露牙，兩隻手垂在胸前 */
  toy: ["P..P.PP.P..P", ".PSPSPPSPSP.", "PSPPPPPPPPSP", ".PPyyyyyyPP.", "PPyeyyyyeyPP", ".PyyyooyyyP.", "PPeweweweePP", ".PPeeeeeePP.", "PyyPPPPPPyyP", ".PyPSPPSPyP.", "P.PPP..PPP.P", "..yyy..yyy.."],
  cat: ["............", "..o.....o...", "..oo...oo...", "..ooooooo...", "..oeoooeo.o.", "..oowkwoo.oo", "...owwwo...o", "...ooooooooo", "...odoodoodo", "...oooooooo.", "...oo.o.ooo.", "...ww.w.ww.."],
};
const INK = { w: "#f3e4c8", k: "#7a4326", t: "#62b8a5", T: "#3f8f80", r: "#e2733d", d: "#b39f95", e: "#140d18", y: "#f2c14e", o: "#d99a55", P: "#d8432f", S: "#9c2b22" };
for (const c of document.querySelectorAll("[data-icon]")) draw(pen(c), ICON[c.dataset.icon], INK);
for (const c of document.querySelectorAll(".art-me")) drawHero(c, 0);

let tick = 0;
function frame() {
  for (const c of document.querySelectorAll(".art-toy")) if (c.offsetParent) toy(pen(c), tick);
  for (const c of document.querySelectorAll(".art-disc")) if (c.offsetParent) disc(pen(c), tick);
}
frame();
if (!reduceMotion) setInterval(() => { if (!document.hidden) { tick++; frame(); } }, 260);
addEventListener("site:lang", frame);   // 減少動態時不會定時重畫，切換語言後要補畫另一份
