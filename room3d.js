/* 工作室的 3D 版：不用任何 3D 套件，直接寫 WebGL2。
   房間由小方塊組成，先畫在低解析度的畫布上再放大，所以邊緣是像素。
   瀏覽器不支援 WebGL2 時，studio.js 的平面版照常使用。 */
const R3 = { W: 150, D: 124, H: 76 };   // 房間的寬、深、高，單位和平面版的一個像素相同

/* ===== 建模：把方塊收集成三角形 ===== */
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
class Model {
  constructor() { this.v = []; }
  quad(a, b, c, d, n, color, glow) {
    const [r, g, bl] = rgb(color);
    for (const p of [a, b, c, a, c, d]) this.v.push(...p, ...n, r, g, bl, glow);
  }
  /* 方塊：左下後角 x,y,z 與寬高深；glow 是自己發光的程度（0 到 1） */
  box(x, y, z, w, h, d, color, glow = 0) {
    const X = x + w, Y = y + h, Z = z + d;
    this.quad([x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z], [0, 0, 1], color, glow);
    this.quad([X, y, z], [x, y, z], [x, Y, z], [X, Y, z], [0, 0, -1], color, glow);
    this.quad([X, y, Z], [X, y, z], [X, Y, z], [X, Y, Z], [1, 0, 0], color, glow);
    this.quad([x, y, z], [x, y, Z], [x, Y, Z], [x, Y, z], [-1, 0, 0], color, glow);
    this.quad([x, Y, Z], [X, Y, Z], [X, Y, z], [x, Y, z], [0, 1, 0], color, glow);
    this.quad([x, y, z], [X, y, z], [X, y, Z], [x, y, Z], [0, -1, 0], color, glow);
    return this;
  }
}
/* 牆面座標：面向牆時，u 往右、v 往上、d 是離牆多遠。四面牆：back、left、right、front */
const WALLS = {
  back:  { n: [0, 0, 1],  len: R3.W, at: (u, w, d0, d) => [u, d0, w, d] },
  left:  { n: [1, 0, 0],  len: R3.D, at: (u, w, d0, d) => [d0, R3.D - u - w, d, w] },
  right: { n: [-1, 0, 0], len: R3.D, at: (u, w, d0, d) => [R3.W - d0 - d, u, d, w] },
  front: { n: [0, 0, -1], len: R3.W, at: (u, w, d0, d) => [R3.W - u - w, R3.D - d0 - d, w, d] },
};
const onWall = (m, wall) => (u, v, w, h, d0, d, color, glow) => {
  const [x, z, sx, sz] = WALLS[wall].at(u, w, d0, d);
  m.box(x, v, z, sx, h, sz, color, glow);
};
/* 點陣圖貼成有厚度的方塊，同色的橫向合併；top 是最上面一列的高度 */
function stamp(put, rows, colors, u, top, d0, d, glow) {
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length;) {
      let k = i + 1;
      while (k < row.length && row[k] === row[i]) k++;
      if (colors[row[i]]) put(u + i, top - j - 1, k - i, 1, d0, d, colors[row[i]], glow);
      i = k;
    }
  });
}

/* ===== 房間內容。main 永遠顯示；四面牆各一組，轉到背面時整組收起 ===== */
/* toy：桌上那台掌機要不要一起建。作品頁會用同一個房間，掌機由 handheld 那邊畫 */
function buildRoom(part, toy = true) {
  const night = part === "night", dim = night || part === "dusk", sky = SKY[part];
  const main = new Model(), group = { main };
  for (const k in WALLS) {
    const m = group[k] = new Model(), put = onWall(m, k), len = WALLS[k].len;
    put(0, 0, len, R3.H, -3, 3, "#5d4a69");
    for (let u = 0; u < len; u += 16) put(u, 26, 1, R3.H - 26, 0, 0.2, "#54415f");
    put(0, 0, len, 24, 0, 0.3, "#4a3956");
    put(0, 24, len, 2, 0, 1, "#7a6386");
    put(0, 0, len, 3, 0, 1, "#2f2338");
  }

  /* 地板與底座 */
  main.box(-3, -8, -3, R3.W + 6, 7, R3.D + 6, "#33253b");
  for (let z = 0, n = 0; z < R3.D; z += 8, n++) {
    const h = Math.min(8, R3.D - z);
    let x = 0, k = n;
    while (x < R3.W) {
      const w = Math.min(R3.W - x, x === 0 ? 18 + (n * 13) % 26 : 38);
      main.box(x, -1, z, w - 1, 1, h - 1, ["#94644a", "#8a5d45", "#9b6b4f"][k++ % 3]);
      x += w;
    }
  }
  main.box(0, -1, 0, R3.W, 0.7, R3.D, "#6a4434");
  /* 地毯 */
  main.box(42, 0, 44, 72, 0.6, 46, "#a5483a").box(44, 0.6, 46, 68, 0.3, 42, "#c9603a");
  for (let x = 48; x < 108; x += 8) main.box(x, 0.9, 49, 4, 0.2, 2, "#f2c14e").box(x, 0.9, 83, 4, 0.2, 2, "#f2c14e");
  for (let z = 54; z < 80; z += 7) main.box(47, 0.9, z, 2, 0.2, 4, "#f2c14e").box(107, 0.9, z, 2, 0.2, 4, "#f2c14e");

  const B = onWall(main, "back"), L = onWall(main, "left"), R = onWall(main, "right");
  const b = onWall(group.back, "back"), l = onWall(group.left, "left"), r = onWall(group.right, "right"), f = onWall(group.front, "front");

  /* ---- 後牆：書架 ---- */
  b(6, 0, 40, 58, 0, 2, "#5d3a28"); b(6, 0, 2, 58, 2, 11, "#7a4e36"); b(44, 0, 2, 58, 2, 11, "#7a4e36");
  const tints = ["#c93a3a", "#62b8a5", "#f2c14e", "#4f7cac", "#e2733d", "#b39f95", "#8a6bb0", "#f3e4c8"];
  for (let s = 0; s < 5; s++) {
    b(6, s * 14, 40, 2, 2, 11, "#8d5c40");
    if (s === 4) break;
    let u = 9, n = s * 5;
    while (u < 43) {
      const w = 2 + (n * 7 + s) % 3, h = 7 + (n * n + s * 3) % 5;
      if ((n + s) % 9 === 6) { u += 4; n++; continue; }
      if (u + w > 44) break;
      b(u, 2 + s * 14, w, h, 2, 7 + n % 2, tints[(n * 3 + s) % 8]);
      b(u, 2 + s * 14 + h - 3, w, 1, 2, 7.2 + n % 2, "#f3e4c8");
      u += w; n++;
    }
  }
  b(20, 58, 9, 6, 3, 8, "#c9603a"); b(19, 63, 11, 2, 2, 10, "#e2834e");
  b(23, 65, 4, 11, 5, 4, "#5f9f5a"); b(17, 69, 6, 3, 5, 3, "#5f9f5a"); b(17, 71, 3, 4, 5, 3, "#5f9f5a"); b(27, 68, 6, 3, 5, 3, "#4f8f4c"); b(31, 70, 3, 4, 5, 3, "#4f8f4c");

  /* ---- 後牆：窗戶與台北天際線 ---- */
  const lit = night ? 0.55 : 0.95;
  b(52, 30, 48, 42, 0, 1.4, "#a5683b");
  [sky[3], sky[2], sky[1], sky[0]].forEach((c, i) => b(55, 33 + i * 9, 42, 9, 1.4, 0.2, c, lit));
  const far = night ? "#1a1530" : part === "day" ? "#5b8f98" : "#7a4a60", near = night ? "#120e22" : part === "day" ? "#40707c" : "#553450";
  for (const [u, w, h] of [[55, 6, 9], [62, 6, 13], [70, 5, 7], [84, 6, 11], [90, 7, 14]]) b(u, 33, w, h, 1.6, 0.2, far, lit);
  for (const [u, w, h] of [[55, 7, 5], [64, 8, 6], [83, 7, 5], [91, 6, 6]]) b(u, 33, w, h, 1.8, 0.2, near, lit);
  b(74, 33, 9, 6, 1.8, 0.3, near, lit);
  for (let i = 0; i < 5; i++) { b(75, 39 + i * 3, 7, 2, 1.8, 0.4, near, lit); b(76, 41 + i * 3, 5, 1, 1.8, 0.3, near, lit); }
  b(77, 54, 3, 2, 1.8, 0.3, near, lit); b(78, 56, 1, 5, 1.8, 0.3, near, lit);
  if (night) {
    for (const [u, v] of [[58, 65], [66, 61], [72, 66], [87, 64], [93, 58], [62, 54]]) b(u, v, 1, 1, 1.6, 0.2, "#f3e4c8", 1);
    b(90, 62, 4, 4, 1.6, 0.2, "#f2c14e", 1);
    for (const [u, v] of [[57, 36], [66, 37], [69, 35], [76, 40], [79, 43], [77, 46], [80, 49], [85, 36], [93, 42], [92, 36], [77, 35]]) b(u, v, 1, 1, 2.1, 0.3, "#f2c14e", 1);
  } else if (part === "day") { b(58, 60, 6, 6, 1.6, 0.2, "#f8e08a", 1); b(84, 62, 10, 2, 1.6, 0.2, "#f3f0e0", 1); b(87, 64, 5, 2, 1.6, 0.2, "#f3f0e0", 1); }
  else b(part === "dawn" ? 58 : 86, 45, 6, 6, 1.4, 0.25, "#f8d06a", 1);
  b(55, 51, 42, 1, 1.4, 1.4, "#a5683b"); b(75.5, 52, 1, 17, 1.4, 1.4, "#a5683b");
  b(50, 28, 52, 3, 0, 5, "#c9885a");
  for (const u of [49, 96]) { b(u, 29, 7, 44, 1, 3, "#c9603a"); b(u + 1, 29, 1, 44, 1, 3.6, "#e2834e"); b(u + 4, 29, 1, 44, 1, 3.6, "#e2834e"); }
  b(46, 73, 60, 2, 1, 4, "#b39f95");

  /* ---- 後牆：黑膠櫃、唱盤、喇叭（轉動的唱片另外畫） ---- */
  B(52, 0, 36, 2, 1, 14, "#6b4633"); B(52, 17, 36, 2, 1, 15, "#d8a878"); B(52, 2, 2, 15, 1, 14, "#6b4633"); B(86, 2, 2, 15, 1, 14, "#6b4633"); B(69, 2, 2, 15, 1, 14, "#6b4633"); B(52, 2, 36, 15, 1, 1, "#4d3226");
  for (let i = 0; i < 15; i++) { const u = 55 + i + (i > 6 ? 2 : 0); if (i !== 14) B(u, 2, 0.8, 12 - (i % 4 === 1 ? 1 : 0), 3, 10, tints[(i * 3) % 8]); }
  B(54, 19, 22, 4, 2, 13, "#a5683b"); B(54, 22.5, 22, 0.6, 2, 13, "#c9885a");
  B(73, 23, 2, 3, 4, 2, "#cfd6d6");
  B(79, 19, 8, 12, 3, 8, "#4d3226"); B(80, 24, 6, 6, 11, 0.4, "#1b1326"); B(82, 26, 2, 2, 11.4, 0.4, "#b39f95"); B(81.5, 20.5, 3, 3, 11, 0.4, "#1b1326");

  /* ---- 後牆：薩克斯風 ---- */
  const gold = "#f2c14e", deep = "#c98a2e", lite = "#f8e08a";
  for (const [u, v, w, h, c, d0 = 9, d = 3] of [[0, 26, 3, 1, "#241a29"], [2, 26, 4, 2, gold], [5, 24, 2, 3, gold], [5, 8, 3, 16, gold], [5, 8, 1, 16, lite, 9.2], [6, 5, 7, 3, gold], [7, 4, 5, 1, deep], [10, 7, 3, 9, gold], [9, 16, 6, 3, gold, 7.5, 6], [8, 19, 8, 1, lite, 6.5, 8], [10, 20, 4, 0.2, deep, 8, 5]]) B(91 + u, v, w, h, d0, d, c);
  for (const v of [21, 18, 15, 12, 9]) B(97, v, 1, 1, 12, 0.5, "#f3f3ec");
  B(98, 1, 1.5, 4, 10, 1.5, "#3a3346"); B(94, 0, 9, 1, 7, 7, "#3a3346");

  /* ---- 後牆：書桌、螢幕、主機 ---- */
  B(108, 18, 40, 2, 1, 21, "#d8a878"); for (const [u, d] of [[109, 2], [145, 2], [109, 19], [145, 19]]) B(u, 0, 2, 18, d, 2, "#7d553e");
  B(134, 0, 9, 15, 4, 14, "#3a3346"); B(136, 2, 1, 11, 18, 0.4, "#62b8a5", 1); B(139, 11, 2, 2, 18, 0.4, "#e2733d", 1);
  B(109, 24, 26, 17, 6, 2, "#140d18"); B(110, 25, 24, 15, 8, 0.3, "#1b2438", 0.7); B(120, 20, 4, 4, 6, 2, "#3a3346"); B(116, 20, 12, 0.6, 4, 7, "#3a3346");
  [[2, 8, "#e2733d"], [4, 12, "#62b8a5"], [4, 7, "#f2c14e"], [6, 11, "#b39f95"], [4, 14, "#62b8a5"], [2, 5, "#e2733d"]].forEach(([u, w, c], i) => B(110 + u, 38 - i * 2, w, 1, 8.3, 0.2, c, 1));
  B(136, 22, 11, 20, 6, 2, "#140d18"); B(137, 23, 9, 18, 8, 0.3, "#1b2438", 0.7); B(140, 20, 3, 2, 6, 2, "#3a3346");
  [6, 10, 5, 13].forEach((h, i) => B(137.5 + i * 2, 24, 1.6, h, 8.3, 0.2, i === 3 ? "#f2c14e" : "#62b8a5", 1));
  B(114, 20, 17, 0.8, 13, 5, "#cfd6d6"); for (let i = 0; i < 3; i++) B(115, 20.8, 15, 0.2, 13.6 + i * 1.5, 0.9, "#8a8fa0");
  B(133, 20, 2, 1, 14, 3, "#cfd6d6"); B(141, 20, 4, 5, 14, 4, "#f3e4c8"); B(141.5, 25, 3, 0.1, 14.5, 3, "#6b3f2a"); B(145, 21, 1, 3, 15.5, 1, "#f3e4c8");

  if (toy) {   /* 掌機躺在鍵盤左邊，點「作品」拿起來的就是這一台 */
    B(108.6, 20, 4.2, 0.9, 14, 6.2, "#e4d3ae"); B(109, 20.9, 3.4, 0.15, 14.4, 2.9, "#4a3956"); B(109.4, 21, 2.6, 0.15, 14.7, 2.2, "#62b8a5", 0.8);
    B(109.1, 20.9, 1.3, 0.25, 18.3, 0.5, "#2b2032"); B(109.5, 20.9, 0.5, 0.25, 17.9, 1.3, "#2b2032"); B(111.9, 20.9, 0.6, 0.3, 17.9, 0.6, "#cf5426"); B(111, 20.9, 0.6, 0.3, 18.5, 0.6, "#cf5426");
  }

  /* ---- 後牆：裝備牆 ---- */
  b(107, 47, 41, 24, 0, 1, "#241a29"); b(108, 48, 39, 22, 1, 0.6, "#9c7350");
  for (let v = 50; v < 69; v += 4) for (let u = 110; u < 146; u += 4) b(u, v, 1, 1, 1.6, 0.1, "#7d5a3e");
  b(111, 65, 14, 2, 2, 1, "#e8eef0"); b(111, 65, 14, 1, 2, 1.2, "#a9b8c0"); b(125, 63, 2, 6, 2, 2, gold); b(127, 65, 4, 2, 2, 1, "#6b3f2a");
  b(111, 55, 9, 6, 2, 1, "#4f7cac"); b(112, 53, 7, 2, 2, 1, "#4f7cac"); b(114, 51, 3, 2, 2, 1, "#4f7cac"); b(115, 51, 1, 10, 3, 0.4, "#f3e4c8"); b(111, 57, 9, 1, 3, 0.4, "#f3e4c8");
  b(125, 51, 6, 7, 2, 3, "#62b8a5"); b(126, 58, 4, 2, 2, 2, "#b39f95"); b(127, 53, 2, 3, 5, 0.3, "#d0f0e4");
  b(135, 60, 10, 1, 2, 1, gold); b(135, 56, 1, 4, 2, 1, gold); b(144, 56, 1, 4, 2, 1, gold); b(136, 55, 3, 1, 2, 1, gold); b(141, 55, 3, 1, 2, 1, gold); b(138, 51, 4, 5, 2, 1.6, "#e2733d"); b(139, 53, 2, 2, 3.6, 0.3, "#f8dc8a");

  /* ---- 左牆：成果櫃 ---- */
  l(66, 0, 42, 62, 0, 2, "#3a2c40"); l(66, 0, 2, 62, 2, 11, "#7a4e36"); l(106, 0, 2, 62, 2, 11, "#7a4e36"); l(65, 62, 44, 2, 0, 14, "#c9885a");
  l(68, 0, 38, 13, 2, 10, "#8f6044"); l(86.6, 1, 0.8, 11, 12, 0.2, "#6b4633"); l(79, 7, 3, 1, 12, 0.8, gold); l(92, 7, 3, 1, 12, 0.8, gold);
  for (const v of [13, 29, 45]) l(68, v, 38, 2, 2, 10, "#c9885a");
  if (dim) l(68, 60, 38, 1, 2, 9, "#f8dc8a", 1);
  ICONS.forEach((icon, i) => { const row = i < 3 ? 0 : i < 6 ? 1 : 2; stamp(l, icon, ICON_COLORS, 69 + (row === 2 ? 1 : i % 3) * 13, 57 - row * 16, 5, 3, 0.12); });
  for (const [u, c] of [[71, gold], [97, "#cfd6d6"]]) { l(u, 20, 6, 5, 4, 5, c); l(u + 2, 17, 2, 3, 5.5, 2, c); l(u + 1, 15, 4, 2, 4.5, 4, c); }

  /* ---- 左牆：白板 ---- */
  l(18, 43, 44, 30, 0, 1, "#241a29"); l(19, 44, 42, 28, 1, 0.6, "#b39f95"); l(20, 46, 40, 25, 1.6, 0.2, "#efe8da");
  for (const [u, v, c] of [[23, 62, "#4f7cac"], [38, 62, "#e2733d"], [38, 50, "#3f8f80"]]) { l(u, v, 9, 6, 1.8, 0.1, c); l(u + 1, v + 1, 7, 4, 1.9, 0.1, "#efe8da"); }
  l(32, 64.5, 6, 1, 1.8, 0.1, "#3a3346"); l(42, 56, 1, 6, 1.8, 0.1, "#3a3346");
  l(22, 57, 11, 1, 1.8, 0.1, "#c93a3a"); for (const [v, w] of [[54, 12], [51, 8], [48, 11]]) l(22, v, w, 1, 1.8, 0.1, "#8a7f90");
  l(51, 61, 7, 7, 1.8, 0.4, gold); l(51, 51, 7, 7, 1.8, 0.4, "#f2a0b0"); l(26, 43, 20, 1, 1, 3, "#b39f95"); l(28, 44, 6, 1, 2, 1, "#c93a3a"); l(37, 44, 6, 1, 2, 1, "#4f7cac");

  /* ---- 左牆：機櫃與三隻公仔 ---- */
  L(26, 0, 30, 26, 1, 16, "#2c2636"); for (let i = 0; i < 4; i++) L(28, 2 + i * 6, 26, 5, 17, 0.4, "#1b1622");
  TOYS.forEach((toy, i) => stamp(L, toy, TOY_COLORS, 27 + i * 10, 26 + toy.length, 7, 4));
  /* 立燈 */
  L(8, 0, 9, 1, 6, 9, "#3a3346"); L(12, 1, 1, 42, 10, 1, "#b39f95"); L(7, 43, 11, 9, 5, 11, dim ? "#f8dc8a" : "#d8c49a", dim ? 1 : 0);

  /* ---- 右牆：手沖吧台，與牆上的杯架 ---- */
  R(58, 0, 48, 18, 1, 14, "#6b4633"); R(57, 18, 50, 2, 0, 17, "#d8a878"); R(59, 1, 46, 2, 15, 0.3, "#4d3226");
  for (let i = 0; i < 3; i++) { R(60 + i * 15, 4, 14, 13, 15, 0.5, "#7d553e"); R(72 + i * 15 - 1, 9, 1, 3, 15.5, 0.7, gold); }
  R(62, 20, 9, 7, 5, 8, "#cfd6d6"); R(63, 27, 7, 2, 6, 6, "#a9b0b8"); R(65.5, 29, 2, 1, 8, 2, "#241a29"); R(59, 25, 3, 1, 8, 2, "#241a29"); R(59, 21, 1, 4, 8, 2, "#241a29"); R(71, 21, 2, 1, 8, 2, "#cfd6d6"); R(73, 21, 1, 6, 8, 2, "#cfd6d6"); R(73, 27, 3, 1, 8, 2, "#cfd6d6");
  R(78, 20, 14, 1, 4, 10, "#6b3f2a"); R(91, 21, 1, 16, 8, 2, "#6b3f2a"); R(80, 31, 11, 1, 7, 4, "#6b3f2a");
  R(81, 21, 8, 4, 5, 8, "#a5562e"); R(81, 25, 8, 3, 5, 8, "#a9c8d0"); R(82.5, 28, 5, 1, 6.5, 5, "#a9c8d0");
  R(83.5, 32, 3, 2, 7.5, 3, "#f3f3ec"); R(82, 34, 6, 1.5, 6, 6, "#f3f3ec"); R(80.5, 35.5, 9, 1.5, 4.5, 9, "#f3f3ec"); R(81.5, 36.6, 7, 0.6, 5.5, 7, "#7a4526");
  R(97, 20, 7, 9, 5, 7, "#3a3346"); R(96.5, 29, 8, 1, 4.5, 8, "#b39f95"); R(100, 30, 1, 3, 8, 1, "#b39f95"); R(100, 32.5, 6, 1, 8, 1, "#b39f95"); R(105, 33, 2, 3, 7.5, 2, "#a5683b");
  r(60, 46, 44, 2, 0, 8, "#c9885a");
  [["#f3e4c8", 63], ["#62b8a5", 72], ["#e2733d", 81]].forEach(([c, u]) => { r(u, 48, 5, 6, 2, 5, c); r(u + 5, 49, 2, 3, 4, 1, c); }); r(92, 48, 6, 8, 2, 5, "#a5683b"); r(92, 56, 6, 1, 2, 5, "#f3e4c8");
  /* Togo 沙發：沒有椅腳，像一條折起來的厚墊子，全身是橫向的皺褶。面向右邊，預設角度看得到側面的弧線 */
  {
    const z = 90, wide = 30, dark = "#a35c2a", tones = ["#cf8344", "#bf7237"];
    const fold = (x, y, w, h, i, inset = 0) => {
      main.box(x, y, z + inset, w, h, wide - inset * 2, tones[i % 2]);
      for (const k of [10, 20]) main.box(x - 0.15, y - 0.15, z + k - 0.3, w + 0.3, h + 0.3, 0.6, dark);   // 縫線
    };
    main.box(61, 0, z + 1, 23, 2, wide - 2, dark);
    /* 坐墊：前緣往下包，往後一道一道 */
    fold(82.5, 2, 3, 3, 1, 1); fold(82, 5, 3, 2.5, 0, 0.5);
    [[78.5, 8.6], [75, 8], [71.5, 8.4], [68, 7.8]].forEach(([x, top], i) => fold(x, 2, 3.5, top - 2, i + 1));
    /* 椅背：往後仰，上緣捲過去 */
    [[63, 2, 6, 4], [62, 6, 7, 3.4], [61, 9.4, 7, 3.2], [60, 12.6, 7, 3], [59.6, 15.6, 6, 2.4]].forEach(([x, y, w, h], i) => fold(x, y, w, h, i, i === 4 ? 1 : 0));
    fold(60.6, 18, 4, 1, 1, 2);
  }

  /* ---- 前牆：門與兩幅畫，轉過來才看得到 ---- */
  f(94, 0, 30, 58, 0, 1, "#3a2418"); f(96, 0, 26, 56, 1, 1, "#8f6044"); for (const v of [6, 31]) for (const u of [99, 111]) f(u, v, 8, 19, 2, 0.4, "#7a4e36"); f(118, 27, 2, 2, 2, 2, gold);
  for (const [u, icon] of [[18, 4], [56, 0]]) { f(u, 36, 24, 26, 0, 1, "#c9885a"); f(u + 2, 38, 20, 22, 1, 0.2, "#efe8da"); stamp(f, ICONS[icon], { ...ICON_COLORS, w: "#b39f95" }, u + 7, 54, 1.2, 0.6); }

  /* 啞鈴 */
  main.box(32, 0, 104, 3, 6, 6, "#3a3346").box(35, 1, 105, 1, 4, 4, "#8a8fa0").box(36, 2, 106, 6, 2, 2, "#b39f95").box(42, 1, 105, 1, 4, 4, "#8a8fa0").box(43, 0, 104, 3, 6, 6, "#3a3346");
  return group;
}

/* 每個物件：可點的範圍（牆面座標）、標籤高度、角色站的位置（房間座標） */
const SPOTS3 = {
  works:  { wall: "back", box: [107, 0, 42, 43, 0, 23], tag: 43, stand: [120, 30] },
  gear:   { wall: "back", box: [107, 47, 41, 24, 0, 4], tag: 72, stand: [111, 30], hides: true },
  window: { wall: "back", box: [48, 29, 56, 45, 0, 6], tag: 74, stand: [80, 32], hides: true },
  vinyl:  { wall: "back", box: [52, 0, 36, 28, 0, 16], tag: 12, stand: [66, 32] },
  sax:    { wall: "back", box: [90, 0, 17, 29, 4, 12], tag: 32, stand: [100, 34], quiet: true },
  books:  { wall: "back", box: [6, 0, 40, 70, 0, 13], tag: 62, stand: [30, 28], hides: true },
  loot:   { wall: "left", box: [65, 0, 44, 64, 0, 14], tag: 66, stand: [30, 40], hides: true },
  toys:   { wall: "left", box: [26, 0, 30, 40, 0, 18], tag: 14, stand: [34, 80] },
  about:  { wall: "right", box: [57, 0, 50, 38, 0, 18], tag: 9, stand: [116, 110] },
  cat:    { at: [56, 0, 62, 20, 20, 12], stand: null, quiet: true }   /* at 會跟著貓改 */,
};
/* 貓會去的地方，第一個是平常待的 */
const CAT_SPOTS = [[66, 68], [100, 72], [30, 88]];

/* ===== 著色器：太陽光＋陰影、晚上的燈，光線分成幾階，看起來像像素畫 ===== */
const VERT = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec4 c;
uniform vec3 X, Y, Z, mid, off; uniform vec3 fit; uniform float yaw;
out vec3 w, nn; out vec4 col;
void main() {
  float s = sin(yaw), k = cos(yaw);
  w = vec3(p.x * k + p.z * s, p.y, p.z * k - p.x * s) + off;
  nn = vec3(n.x * k + n.z * s, n.y, n.z * k - n.x * s);
  col = c;
  vec3 q = w - mid;
  gl_Position = vec4(dot(q, X) * fit.x, dot(q, Y) * fit.y, -dot(q, Z) * fit.z, 1.0);
}`;
const FRAG = `#version 300 es
precision highp float;
in vec3 w, nn; in vec4 col; out vec4 o;
uniform highp sampler2D shade; uniform vec3 lx, ly, lz, mid; uniform vec3 lfit;
uniform vec3 amb, sun; uniform vec3 lamp[3], hue[3]; uniform float reach[3];
void main() {
  vec3 n = normalize(nn), q = w + n * 0.6 - mid;
  vec3 s = vec3(dot(q, lx) * lfit.x, dot(q, ly) * lfit.y, -dot(q, lz) * lfit.z) * 0.5 + 0.5;
  float clear = texture(shade, s.xy).r < s.z - 0.002 ? 0.0 : 1.0;
  float d = max(dot(n, lz), 0.0) * clear;
  vec3 light = amb * (0.86 + 0.14 * n.y + 0.08 * n.x) + sun * floor(d * 5.0 + 0.5) / 5.0;
  for (int i = 0; i < 3; i++) {
    vec3 t = lamp[i] - w; float far = clamp(1.0 - length(t) / reach[i], 0.0, 1.0);
    light += hue[i] * floor(far * far * (0.35 + 0.65 * max(dot(n, normalize(t)), 0.0)) * 7.0 + 0.5) / 7.0;
  }
  o = vec4(mix(min(col.rgb * light, 1.0), col.rgb, col.a), 1.0);
}`;
const FLAT = `#version 300 es
precision mediump float; void main() {}`;

/* ===== 主程式。成功回傳控制用的物件；不支援 WebGL2 時回傳 null ===== */
function createRoom3D({ canvas, buttons, onPick, heroCanvas }) {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: true, powerPreference: "low-power" });
  if (!gl) return null;
  const program = (fs) => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
    const at = {};
    return { p, u: (name) => (at[name] ??= gl.getUniformLocation(p, name)) };
  };
  const paint = program(FRAG), cast = program(FLAT);
  if (!paint || !cast) return null;

  const SHADE = 1024, depth = gl.createTexture(), target = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, depth);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, SHADE, SHADE, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, target);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0);
  gl.drawBuffers([gl.NONE]);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  /* 一個網格：頂點資料＋位置與轉向 */
  const mesh = () => {
    const vao = gl.createVertexArray(), buf = gl.createBuffer();
    gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    [[0, 3, 0], [1, 3, 12], [2, 4, 24]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 40, o); });
    return { off: [0, 0, 0], yaw: 0, show: true, count: 0, vao,
      set(model) { gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(model.v), gl.DYNAMIC_DRAW); this.count = model.v.length / 10; } };
  };
  const M = Object.fromEntries(["main", "back", "left", "right", "front", "live", "disc", "hero", "cat"].map((k) => [k, mesh()]));

  const HOME = Math.PI / 4;
  const S = { cat: [...CAT_SPOTS[0]], dash: null, mood: "sit", tick: 0, az: HOME, el: Math.PI / 6, goal: null, spin: 0, part: "", hero: [...SPOTS3.works.stand], flip: false, frame: 0, walk: null, on: false, seen: false, dirty: true, raf: 0, drag: null, last: 0, spinning: false, w: 0, h: 0, k: 1 };
  const mid = [R3.W / 2, R3.H / 2, R3.D / 2];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  /* 從轉角與俯角算出畫面的右、上、朝外三個方向 */
  const basis = (az, el) => {
    const s = Math.sin(az), c = Math.cos(az), se = Math.sin(el), ce = Math.cos(el);
    return [[c, 0, -s], [-se * s, ce, -se * c], [ce * s, se, ce * c]];
  };
  const SUN = basis(0.95, 0.92);

  function setLight(part) {
    const u = paint.u, night = part === "night", low = part === "dusk" || part === "dawn";
    gl.useProgram(paint.p);
    gl.uniform3fv(u("amb"), night ? [0.42, 0.4, 0.58] : low ? [0.66, 0.54, 0.58] : [0.72, 0.7, 0.76]);
    gl.uniform3fv(u("sun"), night ? [0.16, 0.18, 0.3] : low ? [0.5, 0.32, 0.2] : [0.44, 0.42, 0.38]);
    gl.uniform3fv(u("lamp"), [12, 44, R3.D - 12, 124, 34, 24, 26, 52, 40]);
    const p = night ? 1 : part === "dusk" ? 0.7 : 0;
    gl.uniform3fv(u("hue"), [1.5 * p, 1.05 * p, 0.55 * p, 0.35 * p, 0.75 * p, 0.9 * p, 0.7 * p, 0.5 * p, 0.25 * p]);
    gl.uniform1fv(u("reach"), [96, 58, 44]);
  }

  function setHero() {
    const px = heroCanvas.getContext("2d").getImageData(0, 0, 24, 24).data, m = new Model();
    const at = (x, y) => { const o = (y * 24 + (S.flip ? 23 - x : x)) * 4; return px[o + 3] ? "#" + [0, 1, 2].map((i) => px[o + i].toString(16).padStart(2, "0")).join("") : ""; };
    for (let y = 0; y < 24; y++) for (let x = 0; x < 24;) {
      const c = at(x, y); let k = x + 1;
      while (k < 24 && at(k, y) === c) k++;
      if (c) m.box(x - 12, 23 - y, -1.5, k - x, 1, 3, c, 0.3);
      x = k;
    }
    M.hero.set(m);
    S.dirty = true;
  }

  /* 每 0.6 秒更新一次會動的小東西 */
  function setCat(pose, flip) {
    const c = new Model();
    drawCat((x, y, w, h, color) => c.box(flip ? 10 - x - w : x - 10, 17 - y - h + 1, -2.5, w, h, 5, color), 0, 0, pose, S.tick);
    M.cat.set(c);
    S.dirty = true;
  }
  function live({ part, tick, playing, mood, fx }) {
    if (part !== S.part) {
      S.part = part;
      const g = buildRoom(part);
      for (const k in g) M[k].set(g[k]);
      setLight(part);
    }
    const m = new Model(), L = onWall(m, "left"), B = onWall(m, "back"), R = onWall(m, "right");
    for (let i = 0; i < 4; i++) for (let k = 0; k < 5; k++) L(40 + k * 2.4, 4 + i * 6, 1.2, 1.2, 17.4, 0.3, (tick * 3 + i * 5 + k * 7) % 4 ? "#4a4058" : k === 4 ? "#e2733d" : "#62b8a5", 1);
    if (tick % 2) B(114, 27, 2, 1.4, 8.3, 0.3, "#f3e4c8", 1);
    for (let i = 0; i < 3; i++) R(84 + (tick + i) % 2 + i, 39 + (tick + i * 2) % 4 * 2, 1, 1.4, 8 + i, 1, "#e8dce8", 0.6);
    /* 唱臂：播放時移到唱片上 */
    if (playing) B(67, 25, 7, 0.8, 6, 1, "#cfd6d6"); else B(73.5, 25, 1, 0.8, 5, 8, "#cfd6d6");
    /* 音符從唱盤上飄起來 */
    if (playing) for (let i = 0; i < 2; i++) { const up = (tick + i * 3) % 6; stamp(B, NOTES[i], { k: i ? "#f2c14e" : "#7cc9b7" }, 57 + i * 9 + up % 2, 33 + up * 4, 9 + i * 2, 1, 1); }
    /* 彩蛋：煙火畫在天空和大樓之間；哥吉拉往左噴火 */
    if (fx?.kind === "fire" && M.back.show) for (const [x, y, c] of sparks(fx.n)) B(55 + x, 43 + y, 1, 1, 1.65, 0.1, c, 1);
    if (fx?.kind === "breath") { const len = breathOf(fx.n), h = 3 + fx.n % 2; if (len) { L(47 - len, 34, len, h, 11.2, 2, "#4fb8e0", 1); L(47 - len, 35, len, 1, 11.1, 2.3, "#e8fbff", 1); } }
    M.live.set(m);

    S.tick = tick; S.mood = mood;
    if (!S.dash) setCat(mood, false);
    S.spinning = !!playing;
    S.dirty = true;
    wake();
  }

  /* 唱片：用一排排長條拼成圓，中間是標籤，另加一道反光才看得出在轉 */
  {
    const m = new Model();
    for (let z = -6; z < 6; z++) { const h = Math.round(Math.sqrt(36 - (z + 0.5) ** 2)); m.box(-h, 0, z, h * 2, 0.7, 1, "#17101c"); }
    m.box(-2, 0.7, -2, 4, 0.2, 4, "#e2733d").box(-0.5, 0.9, -0.5, 1, 0.8, 1, "#cfd6d6").box(-5, 0.7, -0.5, 2.4, 0.1, 1, "#7a7088").box(2.6, 0.7, -0.5, 2.4, 0.1, 1, "#7a7088").box(1, 0.9, -1.5, 1, 0.05, 1, "#f2c14e");
    M.disc.set(m);
    M.disc.off = [63, 23.2, 8.5];
  }

  function resize() {
    const box = canvas.parentNode.getBoundingClientRect();
    if (!box.width) return;
    S.w = box.width; S.h = box.height;
    /* 一格像素等於幾個螢幕像素：取整數，放大後才不會有粗有細 */
    const dpr = window.devicePixelRatio || 1, cell = Math.max(1, Math.round(box.width * dpr / 520));
    canvas.width = Math.max(1, Math.round(box.width * dpr / cell));
    canvas.height = Math.max(1, Math.round(box.height * dpr / cell));
    S.dirty = true;
    wake();
  }

  const view = () => {
    const [X, Y, Z] = basis(S.az, S.el), diag = Math.hypot(R3.W + 6, R3.D + 6);
    S.k = Math.min(S.w / (diag + 6), S.h / (diag * Math.sin(S.el) + (R3.H + 8) * Math.cos(S.el) + 8));
    return { X, Y, Z };
  };

  function render() {
    const { X, Y, Z } = view();
    for (const k in WALLS) M[k].show = dot(WALLS[k].n, Z) > 0.02;
    M.hero.off = [S.hero[0], 0, S.hero[1]];
    M.cat.off = [S.cat[0], S.cat[0] > 42 && S.cat[0] < 114 && S.cat[1] > 44 && S.cat[1] < 90 ? 0.9 : 0, S.cat[1]];
    SPOTS3.cat.at = [S.cat[0] - 10, 0, S.cat[1] - 6, 20, 20, 12];
    M.hero.yaw = M.cat.yaw = S.az;
    const all = Object.values(M);
    const draw = (prog, list) => {
      for (const m of list) {
        if (!m.show || !m.count) continue;
        gl.uniform3fv(prog.u("off"), m.off); gl.uniform1f(prog.u("yaw"), m.yaw);
        gl.bindVertexArray(m.vao); gl.drawArrays(gl.TRIANGLES, 0, m.count);
      }
    };
    const camera = (prog, [x, y, z], fit) => { gl.uniform3fv(prog.u("X"), x); gl.uniform3fv(prog.u("Y"), y); gl.uniform3fv(prog.u("Z"), z); gl.uniform3fv(prog.u("mid"), mid); gl.uniform3fv(prog.u("fit"), fit); };
    const lfit = [1 / 125, 1 / 125, 1 / 170];
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);

    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    gl.viewport(0, 0, SHADE, SHADE); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(cast.p);
    camera(cast, SUN, lfit);
    draw(cast, [M.main, M.hero, M.cat, M.disc]);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(paint.p);
    camera(paint, [X, Y, Z], [2 * S.k / S.w, 2 * S.k / S.h, 1 / 260]);
    gl.uniform3fv(paint.u("lx"), SUN[0]); gl.uniform3fv(paint.u("ly"), SUN[1]); gl.uniform3fv(paint.u("lz"), SUN[2]); gl.uniform3fv(paint.u("lfit"), lfit);
    draw(paint, all);
    placeTags(X, Y);
  }

  const boxOf = (s) => {
    if (s.at) return s.at;
    const [u, v, w, h, d0, d] = s.box, [x, z, sx, sz] = WALLS[s.wall].at(u, w, d0, d);
    return [x, v, z, sx, h, sz];
  };
  const project = (p, X, Y) => { const q = p.map((v, i) => v - mid[i]); return [S.w / 2 + dot(q, X) * S.k, S.h / 2 - dot(q, Y) * S.k]; };
  /* 標籤跟著物件走；互相重疊時，把後面的往上推 */
  function placeTags(X, Y) {
    const list = [];
    for (const [id, s] of Object.entries(SPOTS3)) {
      const b = buttons[id], hide = id === "cat" ? !!S.dash : s.hides && !M[s.wall].show;
      b.hidden = hide;
      if (hide) continue;
      const [x, y, z, w, h, d] = boxOf(s);
      const [px, py] = project([x + w / 2, s.tag ?? h, z + d / 2], X, Y);
      list.push({ b, quiet: s.quiet, x: px, y: py, w: b.offsetWidth / 2 + 2, h: b.offsetHeight / 2 + 1 });
    }
    const done = [];
    for (const t of list.sort((a, b) => b.y - a.y)) {
      t.x = Math.min(S.w - t.w, Math.max(t.w, t.x));
      if (!t.quiet) {
        for (let tries = 0, hit; tries < 12 && (hit = done.find((o) => Math.abs(o.x - t.x) < o.w + t.w && Math.abs(o.y - t.y) < o.h + t.h)); tries++) {
          /* 上面沒空間了就往旁邊讓 */
          if (hit.y - hit.h - t.h * 2 >= 0) t.y = hit.y - hit.h - t.h;
          else { const side = t.x === hit.x ? 1 : Math.sign(t.x - hit.x); t.push ??= side; t.x = hit.x + t.push * (hit.w + t.w); t.y = Math.max(t.h, t.y); }
        }
        done.push(t);
      }
      t.y = Math.max(t.h, t.y);
      t.b.style.transform = `translate(${Math.round(t.x)}px, ${Math.round(t.y)}px) translate(-50%, -50%)`;
    }
  }

  /* 點選：從畫面上的點射一條線，找最先碰到的物件 */
  function pick(cx, cy) {
    const { X, Y, Z } = view(), a = (cx - S.w / 2) / S.k, c = (S.h / 2 - cy) / S.k;
    const from = mid.map((m, i) => m + X[i] * a + Y[i] * c + Z[i] * 400);
    /* 射線進入方塊的距離；沒碰到是 Infinity */
    const reach = (b) => {
      let t0 = 0, t1 = Infinity;
      for (let i = 0; i < 3; i++) {
        const inv = -1 / (Z[i] || 1e-9), p = (b[i] - from[i]) * inv, q = (b[i] + b[i + 3] - from[i]) * inv;
        t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q));
      }
      return t0 <= t1 ? t0 : Infinity;
    };
    let best = null, near = Infinity;
    for (const [id, s] of Object.entries(SPOTS3)) {
      if ((s.hides && !M[s.wall].show) || (id === "cat" && S.dash)) continue;
      const far = reach(boxOf(s));
      if (far < near) { near = far; best = id; }
    }
    /* 點到公仔時，順便記下是哪一隻 */
    const toys = best === "toys" ? TOYS.map((toy, i) => reach(boxOf({ wall: "left", box: [27 + i * 10, 26, 10, toy.length, 7, 4] }))) : [];
    S.toy = Math.min(...toys) < Infinity ? toys.indexOf(Math.min(...toys)) : -1;
    return best;
  }

  /* 只有需要時才畫：轉動中、走路中、唱片在轉，或內容有更新 */
  function wake() { if (S.on && S.seen && !S.raf && !document.hidden) { S.last = performance.now(); S.raf = requestAnimationFrame(loop); } }
  function loop(now) {
    S.raf = 0;
    const dt = Math.min(0.05, Math.max(0, (now - S.last) / 1000));   // 第一格的時間可能比 S.last 早
    S.last = now;
    let busy = S.spinning && !reduceMotion;
    if (busy) { M.disc.yaw -= dt * 3.5; S.dirty = true; }
    if (S.goal !== null) {
      const gap = S.goal - S.az;
      S.az = Math.abs(gap) < 0.004 || reduceMotion ? S.goal : S.az + gap * Math.min(1, dt * 7);
      if (S.az === S.goal) S.goal = null;
      S.dirty = busy = true;
    } else if (!S.drag && Math.abs(S.spin) > 0.02) {
      S.az += S.spin * dt; S.spin *= Math.exp(-dt * 4);
      S.dirty = busy = true;
    }
    if (S.walk) {
      const w = S.walk, dx = w.to[0] - S.hero[0], dz = w.to[1] - S.hero[1], far = Math.hypot(dx, dz), step = dt * 95;
      if (far <= step || reduceMotion) { land(w); w.done?.(); }
      else {
        S.hero[0] += dx / far * step; S.hero[1] += dz / far * step; w.gone += step;
        S.flip = dx * Math.cos(S.az) - dz * Math.sin(S.az) < 0;
        const f = Math.floor(w.gone / 7) % 2;
        if (f !== S.frame || w.flip !== S.flip) { S.frame = f; w.flip = S.flip; w.pose(f); }
      }
      S.dirty = busy = true;
    }
    if (S.dash) {
      const g = S.dash, [x, z] = g.path[0], dx = x - S.cat[0], dz = z - S.cat[1], far = Math.hypot(dx, dz), step = dt * 85;
      if (far <= step) { S.cat = [x, z]; g.path.shift(); if (!g.path.length) landCat(); }
      else {
        S.cat[0] += dx / far * step; S.cat[1] += dz / far * step; g.gone += step;
        const flip = dx * Math.cos(S.az) - dz * Math.sin(S.az) > 0, f = Math.floor(g.gone / 9) % 2;
        if (f !== g.frame || flip !== g.flip) { g.frame = f; g.flip = flip; setCat("run" + f, flip); }
      }
      S.dirty = busy = true;
    }
    if (S.dirty) { S.dirty = false; render(); }
    if (busy || S.dirty || S.drag) S.raf = requestAnimationFrame(loop);
  }

  /* 手勢：左右拖曳轉動。手機上下滑仍然是捲頁面；滑鼠上下拖可以調俯角 */
  const local = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  let hot = null;
  const setHot = (id) => {
    if (id === hot) return;
    if (hot) buttons[hot].classList.remove("hot");
    hot = id;
    if (hot) buttons[hot].classList.add("hot");
    canvas.style.cursor = hot ? "pointer" : "grab";
  };
  canvas.addEventListener("pointerdown", (e) => {
    if (e.button) return;
    S.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0, t: performance.now() };
    S.goal = null; S.spin = 0;
    canvas.setPointerCapture(e.pointerId);
    wake();
  });
  canvas.addEventListener("pointermove", (e) => {
    const g = S.drag;
    if (!g) { if (e.pointerType === "mouse") setHot(pick(...local(e))); return; }
    if (e.pointerId !== g.id) return;
    const dx = e.clientX - g.x, dy = e.clientY - g.y, now = performance.now();
    g.far += Math.abs(dx) + Math.abs(dy);
    if (g.far > 5) {
      const turn = -dx / Math.max(260, S.w) * 2.6;
      S.az += turn;
      S.spin = Math.max(-2.2, Math.min(2.2, 0.7 * S.spin + 0.3 * turn / Math.max(0.008, (now - g.t) / 1000)));
      if (e.pointerType === "mouse") S.el = Math.min(1.05, Math.max(0.26, S.el + dy * 0.004));
      canvas.style.cursor = "grabbing";
      S.dirty = true;
    }
    g.x = e.clientX; g.y = e.clientY; g.t = now;
    wake();
  });
  const drop = (e) => {
    const g = S.drag;
    if (!g || e.pointerId !== g.id) return;
    S.drag = null;
    canvas.style.cursor = "grab";
    if (performance.now() - g.t > 80 || reduceMotion) S.spin = 0;
    if (e.type === "pointerup" && g.far <= 5) { S.spin = 0; const id = pick(...local(e)); if (id) onPick(id, S.toy); }
    wake();
  };
  canvas.addEventListener("pointerup", drop);
  canvas.addEventListener("pointercancel", drop);
  canvas.addEventListener("pointerleave", () => { if (!S.drag) setHot(null); });
  canvas.addEventListener("webglcontextlost", () => api.onLost?.());
  document.addEventListener("visibilitychange", wake);
  new ResizeObserver(resize).observe(canvas.parentNode);
  let greeted = false;
  new IntersectionObserver((list) => {
    S.seen = list.at(-1).isIntersecting;   // 一次可能來好幾筆，最後一筆才是現在的狀態
    /* 走到一半被捲出畫面：直接站到定點，也不再捲動頁面，免得訪客捲回來時突然跳走 */
    if (!S.seen && S.walk) land(S.walk);
    if (!S.seen && S.dash) landCat();
    /* 第一次看到時轉一小段，讓人知道這個房間可以轉 */
    if (S.seen && S.on && !greeted) { greeted = true; if (!reduceMotion) { S.az = HOME + 0.7; S.goal = HOME; } }
    wake();
  }, { threshold: 0.15 }).observe(canvas.parentNode);

  /* 跑到定點 */
  function landCat() {
    const g = S.dash;
    S.dash = null;
    S.cat = [...g.end];
    setCat(S.mood.startsWith("run") ? "sit" : S.mood, false);
  }
  function runCat(to) {
    S.dash = { path: [[...CAT_SPOTS[to]]], end: CAT_SPOTS[to], gone: 0, frame: -1, flip: null };
    if (reduceMotion || !S.on || !S.seen) landCat();
    wake();
  }
  function land(w) { S.hero = [...w.to]; S.walk = null; S.frame = 0; S.flip = false; w.pose(0); }

  const api = {
    state: S, live, setHero, runCat, pick, render,
    show(on) { S.on = on; if (on) resize(); },
    turn(dir) { S.spin = 0; S.goal = (Math.round((S.goal ?? S.az) / (Math.PI / 4)) + dir) * Math.PI / 4; wake(); },
    walk(id, pose, done) { const to = SPOTS3[id].stand; S.walk = { to, pose, done, gone: 0 }; if (S.seen) wake(); else { land(S.walk); done?.(); } },
    onLost: null,
  };
  return api;
}
