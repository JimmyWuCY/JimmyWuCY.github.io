/* 像素工作室：走完關卡後的房間。點物件切換下面的內容。
   這裡是平面版與共用的互動；3D 版在 room3d.js。平面版只當備援，新東西不用再畫一份。
   這個檔案沒載入時，index.html 的所有內容會照原樣全部列出來。 */

/* ===== 畫房間：左右各一張 160×112，桌機並排、手機上下疊 ===== */
const ROOM_W = 160, ROOM_H = 112;

/* 工作成果的小圖示，順序和 site.js 的 items 相同（四關戰利品，再接支線） */
const ICONS = [
  [".........y", "........yo", "..y....yo.", ".yoy..yo..", "yo.oyyo...", "....oo....", "bb.bb.bb.b", "bb.bb.bb.b", "bb.bb.bb.b", "wwwwwwwwww"],
  [".wwwwwww..", ".wbbbbbw..", ".wwwwwww..", ".wdddwww..", ".wwwwwww..", ".wddwwtt..", ".wwwwttttt", ".wwwwtwwtt", ".....ttttt", "......ttt."],
  ["dddddddddd", "dkkkkkkkkd", "dkkkkkktkd", "dktkkktkkd", "dkktktkkkd", "dkkktkkokd", "dkkkkkkkkd", "dddddddddd", "....dd....", "..dddddd.."],
  ["..........", "..........", "ww........", "www..w....", "wwwwwow...", "wwwwwwoww.", "twwwwwwwww", "tttttwwwww", "oooooooooo", ".........."],
  ["yyyyyyyyyy", "ybbbbbbbby", "ybbbbbwbby", "ybbbbbbbby", "ybbobbbbby", "yboootbbby", "yoootttbby", "yootttttby", "yyyyyyyyyy", ".........."],
  ["..tttt....", ".tt..tt...", ".tt..tt...", ".tt.yytyy.", "..ttyt.yy.", "...yytyy..", "..yy.tyt..", "..yy..tt..", "...yyyy...", ".........."],
  ["....yy....", ".yyyyyyyy.", ".y..yy..y.", "y.y.yy.y.y", "y.y.yy.y.y", "ooo.yy.ooo", ".o..yy..o.", "....yy....", "...yyyy...", "..yyyyyy.."],
];
const ICON_COLORS = { y: "#f2c14e", o: "#e2733d", t: "#62b8a5", w: "#f3e4c8", d: "#b39f95", k: "#1b1326", b: "#4f7cac" };

/* 台灣現在的時段：決定窗外天色與房間燈光。日出日落用當天日期算，所以冬天比較早天黑 */
function dayPart({ hour, rise, set }) {
  if (hour >= rise - 0.5 && hour < rise + 0.7) return "dawn";
  if (hour >= rise + 0.7 && hour < set - 0.8) return "day";
  if (hour >= set - 0.8 && hour < set + 0.5) return "dusk";
  return "night";
}
/* 台北（北緯 25.03、東經 121.56）的日出日落，單位是小時，誤差幾分鐘；n 是一年的第幾天 */
function sunTimes(n) {
  const rad = Math.PI / 180, b = 2 * Math.PI * (n - 81) / 364, lat = 25.03 * rad;
  const tilt = 23.45 * rad * Math.sin(b);
  const noon = 12 - (121.56 - 120) / 15 - (9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b)) / 60;
  const half = Math.acos((Math.sin(-0.833 * rad) - Math.sin(lat) * Math.sin(tilt)) / (Math.cos(lat) * Math.cos(tilt))) / rad / 15;
  return { rise: noon - half, set: noon + half };
}
const SKY = {
  dawn: ["#5a4a78", "#a8687a", "#e89a78", "#f8d09a"],
  day: ["#4f8fae", "#6fb0c0", "#9accc8", "#d4e8d0"],
  dusk: ["#3a2a5a", "#8a4668", "#d86a4e", "#f4a85a"],
  night: ["#0f0c22", "#17142e", "#221c3e", "#33284e"],
};

/* r(x, y, 寬, 高, 顏色) 畫一個方塊 */
function drawSprite(r, rows, x, y, colors) {
  rows.forEach((row, j) => [...row].forEach((ch, i) => { if (colors[ch]) r(x + i, y + j, 1, 1, colors[ch]); }));
}
const drawIcon = (r, icon, x, y) => drawSprite(r, icon, x, y, ICON_COLORS);

const TOYS = [
  ["r..r.r..r", ".rr.r.rr.", "rrrrrrrrr", ".ryyyyyr.", "rrykykyrr", ".ryyyyyr.", "rrykkkyrr", ".rryyyrr.", "rrrrrrrrr", ".yrorory.", "rrrorrrrr", ".rr...rr.", ".yy...yy."],
  ["...y.y...", "...yyy...", ".aa.y.aa.", ".abbbbba.", ".bkbbbkb.", ".bbbkbbb.", ".bwwwwwb.", "..bwkwb..", ".bbbbbbb.", "bbawwwabb", ".bbwwwbb.", ".bb...bb.", ".aa...aa."],
  ["..ggg.....", ".gyggg....", "gggggg.l..", "wwgggg.l..", "..gggggl..", ".ggggggll.", "gg.dgggggl", "...ddggggl", "..dddgggg.", "..ddggggg.", ".gggg.gggg", "..gg..gg.g", ".www..www."],
];
const TOY_COLORS = { r: "#d8432f", o: "#f08a4a", y: "#f2c14e", k: "#241a29", b: "#d9a45a", a: "#8f5a34", w: "#f3e4c8", g: "#66766f", d: "#93a298", l: "#a9d8e8" };

/* 虎斑貓：坐著（尾巴兩格）、趴睡、捲成一團、伸懶腰；打哈欠是坐姿換掉臉 */
const CAT = {
  sit: [
    ".k.....k............", ".ko...ok............", ".kookook............", ".ookokoo............", "ooookoooo...........", "ogeoooego...........",
    "oooowoooo...........", "kowwpwwok...........", ".owwwwwo............", "..owwwoookk.........", "..wwwwoookooo.......", "..wwwwookoookoo.....",
    "..owwwoookoookoo....", "..owwooookoookook...", "..owwoookoookoooo...", "..owwookooookoook.oo", "..owwoooookooooooook", "..www.wwwooooookook.",
  ],
  sleep: [
    "....................", "....................", "....................", "....................",
    "....................", "....................", "....................", "....................",
    ".k....k.............", ".ok..ko...okookoo...", ".oookooo.ookoookooo.", ".ookokooooookoookooo",
    "oooooooookoooookoooo", "okkoookkookoooookooo", "oowwpwwooookooooooko", "owwwwwwooooooooooook",
    ".wwwwwoooooookokokok", "..wwwwwwokookookoook",
  ],
  curl: [
    "", "", "", "", "", "", "", "",
    "......oookoooo......", "....ookooookooko....", "...dokooookooookoo..", ".k.ddkdoooookoooko..", ".okoookdooooookooook",
    ".ooooooodooooooooooo", ".okkokkodddddddddooo", ".owwpwwdookoookooood", "..wwwwwdkookoookooo.", "...wwwkkkooookooo...",
  ],
  stretch: [
    "", "", "", "",
    "..................k.", ".................kk.", ".................oo.", "............ooookoo.", "..........ookookooo.",
    ".k..k....oookookoooo", ".okko...ookookookooo", "oooooo.oookookoooooo", "okkokkooookoookooook", "oowpwwoookooooo.oooo",
    ".owwwwoooooow...okoo", ".owwwwwooow.....oooo", "wwwooooow.......okoo", "wwww.wwww.......wwww",
  ],
};
/* 跑：伸直騰空、收腳落地兩格，面向左 */
CAT.run0 = ["", "", "", "", "", ".k..k............kk.", ".okko...........oko.", "ooooooookookoo.oko..", "ogeokoookoookoooo...", "owwooookoookooooo...", "pwwwoooooookooooo...", ".wwwwoooooooookooo..", "..wwwwwwoooooooooo..", "oooo..ww......ooooo.", "kk...............ook", "", "", ""];
CAT.run1 = ["", "", "", "", "", "", ".k..k..........kkk..", ".okko.........oo.kk.", "ooooooookookooo.....", "ogeokooookookoo.....", "owwoookoookoooo.....", "pwwwooooookoooo.....", ".wwwooooooooooo.....", "..wwwwwoooooooo.....", "...wwoooowooooo.....", "....oooo.ooo.oo.....", "...oo..oookk.oo.....", "...ww..www...ww....."];
/* 哈欠：半開與張大，只換第 5 到 8 列（眼睛到嘴巴） */
for (const [name, face] of [["yawn0", ["okkoookko", "oooowoooo", "kowwpwwok", ".owwewwo."]], ["yawn", ["okkoookko", "oowwpwwoo", "kowepewok", ".oweeewo."]]])
  CAT[name] = CAT.sit.map((row, i) => (face[i - 5] ? face[i - 5] + row.slice(9) : row))
const CAT_COLORS = { o: "#c98f5a", k: "#5d3a28", w: "#f3e4c8", e: "#241a29", g: "#9fc46a", p: "#e29a90", d: "#a8703f" };
function drawCat(r, x, y, mood, tick) {
  drawSprite(r, CAT[mood], x, y, CAT_COLORS);
  if ((mood === "sit" || mood.startsWith("yawn")) && tick % 4 < 2) { r(x + 19, y + 11, 1, 5, "#c98f5a"); r(x + 19, y + 10, 1, 2, "#5d3a28"); r(x + 19, y + 13, 1, 1, "#5d3a28"); }
  if (mood === "curl" && tick % 4 < 2) r(x + 7, y + 7, 5, 1, "#c98f5a");   // 呼吸
  if ((mood === "sleep" || mood === "curl") && tick % 6 < 3) { drawSprite(r, ["wwww", "..w.", ".w..", "wwww"], x + 5, y + 1, CAT_COLORS); }
}

/* 唱盤上的黑膠：斜看是一片扁橢圓；播放時反光會繞圈 */
function drawVinyl(r, tick, playing) {
  r(60, 60, 14, 1, "#140d18"); r(58, 61, 18, 2, "#140d18"); r(60, 63, 14, 1, "#140d18");
  r(65, 61, 4, 1, "#e2733d"); r(66, 62, 2, 1, "#e2733d");
  const [x, y] = [[60, 61], [63, 60], [71, 60], [74, 61], [71, 63], [62, 63]][playing ? tick % 6 : 0];
  r(x, y, 2, 1, "#6a6078");
  r(78, 58, 2, 6, "#cfd6d6"); r(playing ? 72 : 77, playing ? 60 : 59, playing ? 6 : 1, 1, "#cfd6d6");
}

function drawShell(r, dark) {
  r(0, 0, 160, 84, dark ? "#3a2c48" : "#54415f");
  for (let x = 0; x < 160; x += 16) r(x, 0, 1, 62, dark ? "#33263f" : "#4c3a57");
  r(0, 62, 160, 22, dark ? "#2d2138" : "#40314b");
  r(0, 61, 160, 2, dark ? "#524160" : "#70597c");
  r(0, 82, 160, 2, "#241a29");
  r(0, 84, 160, 28, dark ? "#6a4636" : "#8a5d45");
  for (const [y, off] of [[90, 0], [97, 20], [105, 8]]) {
    r(0, y, 160, 1, dark ? "#553729" : "#724a37");
    for (let x = off; x < 160; x += 40) r(x, y - 6, 1, 6, dark ? "#553729" : "#724a37");
  }
}

function drawLeftRoom(r, part) {
  const dark = part === "night", sky = SKY[part];
  drawShell(r, dark);

  /* 窗戶：台北天際線 */
  r(56, 12, 52, 44, "#241a29");
  r(57, 13, 50, 42, "#a5683b");
  r(60, 16, 44, 36, sky[0]);
  r(60, 25, 44, 9, sky[1]);
  r(60, 34, 44, 9, sky[2]);
  r(60, 43, 44, 9, sky[3]);
  if (dark) {
    for (const [x, y] of [[64, 19], [73, 23], [86, 18], [99, 27], [68, 31], [91, 25]]) r(x, y, 1, 1, "#f3e4c8");
    r(95, 18, 5, 5, "#f2c14e"); r(94, 18, 3, 3, sky[0]);
  } else if (part === "day") {
    r(63, 19, 6, 6, "#f8e08a");
    r(88, 21, 10, 2, "#f3f0e0"); r(91, 19, 5, 2, "#f3f0e0");
  } else r(part === "dawn" ? 64 : 92, 36, 6, 6, "#f8d06a");
  const far = dark ? "#1a1530" : part === "day" ? "#5b8f98" : "#7a4a60";
  const near = dark ? "#120e22" : part === "day" ? "#40707c" : "#553450";
  for (const [x, h] of [[60, 9], [66, 13], [72, 7], [90, 11], [96, 8], [100, 14]]) r(x, 52 - h, 6, h, far);
  /* 101：一節一節往上 */
  r(83, 24, 1, 5, near); r(82, 29, 3, 2, near);
  for (let i = 0; i < 5; i++) { r(80, 31 + i * 3, 7, 2, near); r(81, 33 + i * 3, 5, 1, near); }
  r(79, 46, 9, 6, near);
  for (const [x, h] of [[60, 5], [69, 6], [76, 4], [88, 5], [97, 6]]) r(x, 52 - h, 7, h, near);
  if (dark) for (const [x, y] of [[62, 49], [68, 42], [71, 48], [82, 32], [84, 35], [82, 38], [84, 41], [81, 48], [92, 44], [99, 48], [102, 41]]) r(x, y, 1, 1, "#f2c14e");
  r(81, 16, 1, 8, "#a5683b"); r(60, 33, 44, 1, "#a5683b");
  r(54, 55, 56, 3, "#c9885a"); r(54, 58, 56, 1, "#241a29");
  for (const x of [52, 105]) { r(x, 10, 7, 46, "#c9603a"); r(x + 2, 10, 1, 46, "#a04a2e"); r(x + 5, 10, 1, 46, "#e2834e"); }
  r(50, 9, 64, 2, "#b39f95");

  /* 書架 */
  r(8, 26, 42, 60, "#241a29");
  r(9, 27, 40, 58, "#7a4e36");
  const tints = ["#c93a3a", "#62b8a5", "#f2c14e", "#4f7cac", "#e2733d", "#b39f95", "#8a6bb0", "#f3e4c8"];
  for (let s = 0; s < 4; s++) {
    const y = 29 + s * 14;
    r(11, y, 36, 12, "#241a29");
    let x = 12, n = s * 5;
    while (x < 43) {
      const w = 2 + (n * 7 + s) % 3, h = 7 + (n * n + s * 3) % 5;
      if ((n + s) % 9 === 6) { x += 4; n++; continue; }
      if (x + w > 46) break;
      r(x, y + 12 - h, w, h, tints[(n * 3 + s) % 8]);
      r(x, y + 14 - h, w, 1, "#f3e4c8");
      x += w; n++;
    }
  }
  r(9, 85, 40, 3, "#5d3a28");
  r(30, 19, 9, 7, "#c9603a"); r(29, 19, 11, 2, "#e2834e");
  for (const [x, y, w, h] of [[31, 12, 3, 7], [35, 10, 3, 9], [27, 15, 4, 3], [38, 14, 5, 3], [42, 17, 2, 6]]) r(x, y, w, h, "#5f9f5a");

  /* 黑膠櫃與唱盤（唱片本身在 drawVinyl，會轉） */
  r(54, 69, 34, 2, "#d8a878"); r(54, 71, 34, 17, "#6b4633"); r(54, 71, 34, 1, "#241a29");
  r(56, 73, 30, 13, "#241a29"); r(71, 73, 1, 13, "#6b4633");
  ["#c93a3a", "#f3e4c8", "#62b8a5", "#f2c14e", "#4f7cac", "#b39f95", "#e2733d", "#8a6bb0"].forEach((c, i) => {
    r(57 + i * 2, 75, 1, 11, c);
    if (i < 6) r(73 + i * 2, 75 + (i % 3 === 1 ? 1 : 0), 1, 11 - (i % 3 === 1 ? 1 : 0), c);
  });
  r(56, 64, 25, 5, "#a5683b"); r(56, 64, 25, 1, "#c9885a"); r(58, 69, 2, 1, "#241a29"); r(77, 69, 2, 1, "#241a29");
  r(82, 60, 5, 9, "#f2c14e"); r(83, 61, 3, 3, "#c9603a"); r(83, 66, 3, 1, "#6b3f2a");

  /* 薩克斯風：直管、彎頸、往上翻的喇叭口 */
  const gold = "#f2c14e", deep = "#c98a2e", lite = "#f8e08a";
  r(93, 61, 3, 1, "#241a29"); r(95, 60, 4, 2, gold); r(98, 61, 2, 3, gold);
  r(98, 64, 3, 16, gold); r(98, 64, 1, 16, lite); r(100, 64, 1, 16, deep);
  r(99, 80, 7, 3, gold); r(100, 82, 5, 1, deep); r(103, 72, 3, 9, gold); r(105, 72, 1, 9, deep);
  r(102, 69, 6, 3, gold); r(102, 68, 7, 1, lite); r(103, 69, 4, 1, deep);
  for (const y of [66, 69, 72, 75, 78]) r(99, y, 1, 1, "#f3f3ec");
  r(97, 83, 9, 1, "#3a3346"); r(101, 84, 1, 3, "#3a3346"); r(97, 87, 9, 1, "#3a3346");

  /* 咖啡吧 */
  r(116, 42, 38, 2, "#c9885a"); r(116, 44, 38, 1, "#241a29");
  for (const [x, c] of [[119, "#f3e4c8"], [128, "#62b8a5"], [137, "#e2733d"]]) { r(x, 36, 5, 6, c); r(x + 5, 37, 2, 3, c); r(x + 5, 38, 1, 1, dark ? "#3a2c48" : "#54415f"); }
  r(147, 34, 5, 8, "#a5683b"); r(147, 34, 5, 2, "#f3e4c8");
  r(114, 68, 44, 3, "#d8a878"); r(114, 71, 44, 17, "#6b4633"); r(114, 71, 44, 1, "#241a29");
  for (const x of [116, 130, 144]) { r(x, 73, 12, 13, "#7d553e"); r(x + 9, 78, 1, 3, "#f2c14e"); }
  /* 手沖：細口壺、濾杯架與下壺、磨豆機 */
  r(117, 60, 8, 8, "#cfd6d6"); r(117, 60, 8, 1, "#f3f3ec"); r(118, 58, 6, 2, "#8a8fa0"); r(120, 57, 2, 1, "#241a29");
  r(115, 60, 2, 1, "#241a29"); r(114, 61, 1, 4, "#241a29"); r(115, 65, 2, 1, "#241a29");
  r(125, 65, 2, 1, "#cfd6d6"); r(127, 60, 1, 5, "#cfd6d6"); r(128, 58, 1, 2, "#cfd6d6"); r(129, 57, 2, 1, "#cfd6d6");
  r(131, 67, 13, 1, "#6b3f2a"); r(143, 52, 1, 15, "#6b3f2a"); r(132, 56, 12, 1, "#6b3f2a");
  r(133, 51, 9, 1, "#f3e4c8"); r(133, 52, 9, 1, "#f3f3ec"); r(134, 53, 7, 1, "#f3f3ec"); r(135, 54, 5, 1, "#f3f3ec"); r(136, 55, 3, 2, "#f3f3ec"); r(134, 51, 7, 1, "#a5683b");
  r(135, 59, 5, 1, "#a9c8d0"); r(134, 60, 7, 7, "#a9c8d0"); r(134, 63, 7, 4, "#a5562e"); r(134, 60, 1, 3, "#d8ecf0");
  r(148, 58, 7, 10, "#3a3346"); r(149, 63, 5, 4, "#5a4a62"); r(147, 57, 9, 1, "#b39f95"); r(151, 54, 1, 3, "#b39f95"); r(151, 53, 5, 1, "#b39f95"); r(155, 51, 2, 2, "#a5683b");

  drawRug(r, 70, 98);
}

function drawRug(r, x, w) {
  r(x, 100, w, 9, "#a5483a"); r(x + 1, 101, w - 2, 7, "#c9603a");
  for (let i = x + 4; i < x + w - 4; i += 6) r(i, 104, 3, 1, "#f2c14e");
}

function drawRightRoom(r, part) {
  const dark = part === "night";
  drawShell(r, dark);

  /* 白板：架構圖 */
  r(6, 10, 42, 33, "#241a29"); r(7, 11, 40, 31, "#b39f95"); r(8, 12, 38, 28, "#efe8da");
  for (const [x, y, c] of [[11, 15, "#4f7cac"], [25, 15, "#e2733d"], [25, 27, "#3f8f80"]]) { r(x, y, 9, 6, c); r(x + 1, y + 1, 7, 4, "#efe8da"); }
  r(20, 18, 5, 1, "#3a3346"); r(23, 17, 1, 3, "#3a3346"); r(29, 21, 1, 6, "#3a3346"); r(28, 25, 3, 1, "#3a3346");
  r(10, 26, 10, 1, "#c93a3a"); r(10, 29, 12, 1, "#8a7f90"); r(10, 32, 8, 1, "#8a7f90"); r(10, 35, 11, 1, "#8a7f90");
  r(37, 14, 7, 7, "#f2c14e"); r(38, 16, 5, 1, "#a5683b"); r(38, 18, 3, 1, "#a5683b"); r(37, 24, 7, 7, "#f2a0b0");
  r(12, 41, 6, 1, "#c93a3a"); r(20, 41, 6, 1, "#4f7cac");

  /* 機櫃 */
  r(13, 58, 28, 30, "#140d18"); r(14, 59, 26, 28, "#3a3346");
  for (let i = 0; i < 4; i++) { r(16, 61 + i * 6, 22, 5, "#241a29"); for (let k = 0; k < 5; k++) r(25 + k * 2, 63 + i * 6, 1, 1, "#5d5270"); }

  /* 公仔：皮古蒙、布斯卡、哥吉拉 */
  TOYS.forEach((toy, i) => drawSprite(r, toy, 13 + i * 9, 58 - toy.length, TOY_COLORS));

  /* 啞鈴 */
  r(43, 91, 3, 6, "#3a3346"); r(46, 92, 1, 4, "#8a8fa0"); r(47, 93, 5, 2, "#b39f95"); r(52, 92, 1, 4, "#8a8fa0"); r(53, 91, 3, 6, "#3a3346"); r(43, 91, 3, 1, "#6a6078"); r(53, 91, 3, 1, "#6a6078");

  /* 裝備牆：主武器、副手、被動、飾品 */
  r(54, 9, 52, 25, "#241a29"); r(55, 10, 50, 23, "#9c7350");
  for (let y = 12; y < 32; y += 4) for (let x = 57; x < 104; x += 4) r(x, y, 1, 1, "#7d5a3e");
  r(59, 14, 14, 2, "#e8eef0"); r(59, 15, 14, 1, "#a9b8c0"); r(73, 12, 2, 6, "#f2c14e"); r(75, 14, 4, 2, "#6b3f2a");
  r(59, 21, 9, 6, "#4f7cac"); r(60, 27, 7, 2, "#4f7cac"); r(62, 29, 3, 2, "#4f7cac"); r(63, 21, 1, 9, "#f3e4c8"); r(59, 24, 9, 1, "#f3e4c8");
  r(75, 23, 6, 7, "#62b8a5"); r(76, 21, 4, 2, "#b39f95"); r(77, 25, 2, 3, "#d0f0e4");
  r(88, 20, 10, 1, "#f2c14e"); r(88, 20, 1, 5, "#f2c14e"); r(97, 20, 1, 5, "#f2c14e"); r(91, 25, 4, 5, "#e2733d"); r(92, 26, 2, 2, "#f8dc8a"); r(89, 25, 2, 1, "#f2c14e"); r(95, 25, 2, 1, "#f2c14e");

  /* 書桌與螢幕 */
  if (dark) r(56, 40, 52, 26, "#43345a");
  r(60, 42, 27, 19, "#140d18"); r(61, 43, 25, 16, "#1b2438");
  [[3, 9, "#e2733d"], [5, 12, "#62b8a5"], [5, 7, "#f2c14e"], [7, 11, "#b39f95"], [5, 14, "#62b8a5"], [3, 5, "#e2733d"]].forEach(([x, w, c], i) => r(60 + x, 45 + i * 2, w, 1, c));
  r(72, 61, 3, 4, "#3a3346"); r(68, 65, 11, 1, "#3a3346");
  r(89, 40, 15, 22, "#140d18"); r(90, 41, 13, 19, "#1b2438");
  [6, 9, 5, 12, 10].forEach((h, i) => r(91 + i * 2 + (i > 2 ? 1 : 0), 58 - h, 2, h, i === 3 ? "#f2c14e" : "#62b8a5"));
  r(95, 62, 3, 3, "#3a3346"); r(92, 65, 9, 1, "#3a3346");
  r(52, 66, 58, 3, "#d8a878"); r(52, 69, 58, 1, "#241a29");
  r(54, 70, 3, 18, "#7d553e"); r(105, 70, 3, 18, "#7d553e");
  r(64, 64, 16, 2, "#cfd6d6"); r(65, 64, 14, 1, "#8a8fa0"); r(82, 64, 3, 2, "#cfd6d6");
  r(55, 60, 4, 6, "#f3e4c8"); r(54, 61, 1, 3, "#f3e4c8"); r(55, 60, 4, 1, "#6b3f2a");
  r(92, 71, 10, 17, "#241a29"); r(93, 72, 8, 15, "#3a3346"); r(95, 74, 1, 11, "#62b8a5"); r(98, 74, 2, 2, "#e2733d");

  /* 成果櫃 */
  r(114, 20, 42, 68, "#241a29"); r(115, 21, 40, 66, "#7a4e36"); r(117, 24, 36, 48, dark ? "#2a2036" : "#3a2c40");
  if (dark) r(117, 24, 36, 1, "#f8dc8a");
  r(113, 19, 44, 2, "#c9885a");
  for (let s = 0; s < 3; s++) r(117, 38 + s * 16, 36, 2, "#c9885a");
  ICONS.forEach((icon, i) => {
    const row = i < 3 ? 0 : i < 6 ? 1 : 2, col = row === 2 ? 1 : i % 3;
    drawIcon(r, icon, 118 + col * 12, 28 + row * 16);
  });
  r(119, 62, 6, 5, "#f2c14e"); r(121, 67, 2, 2, "#f2c14e"); r(120, 69, 4, 1, "#f2c14e");
  r(145, 62, 6, 5, "#cfd6d6"); r(147, 67, 2, 2, "#cfd6d6"); r(146, 69, 4, 1, "#cfd6d6");
  for (const x of [117, 136]) { r(x, 74, 17, 11, "#8f6044"); r(x + 7, 78, 3, 1, "#f2c14e"); }

  drawRug(r, -8, 98);
}

/* ===== 互動 =====
   用到 site.js 的 $、el、T、drawHero、heroLook、SOUND、hasGsap、reduceMotion。 */

/* room 0 左 1 右；box 是可以點的範圍（房間座標）；stand 是角色站的位置；
   show 對應 index.html 裡 section 的 data-room，點了會在房間視窗打開；沒有 show 的只說話 */
const SPOTS = [
  { id: "works", room: 1, box: [52, 39, 58, 49], stand: 81, show: "works" },
  { id: "loot", room: 1, box: [114, 19, 42, 69], stand: 135, show: "loot" },
  { id: "gear", room: 1, box: [54, 9, 52, 25], stand: 64, show: "gear" },
  { id: "about", room: 0, box: [114, 34, 44, 54], stand: 134, show: "about" },
  { id: "books", room: 0, box: [8, 19, 42, 69], stand: 29, show: "books" },
  { id: "window", room: 0, box: [52, 9, 60, 47], stand: 82 },
  { id: "vinyl", room: 0, box: [53, 57, 36, 31], stand: 43, label: 100, act: () => Music.flip() },
  { id: "toys", room: 1, box: [12, 47, 30, 41], stand: 27, label: 60 },
  { id: "sax", room: 0, box: [90, 57, 20, 31], stand: 126, quiet: true, act: () => Music.jam() },
  { id: "cat", room: 0, box: [93, 89, 22, 18], quiet: true, act: scareCat },
];
const studio = { on: false, next: null, at: SPOTS[0], x: 0, y: 0, frame: 0, part: "", tick: 0, walk: null, line: "hello" };
/* 冒出來的音符，兩種輪流 */
const NOTES = [["..kk", "..k.", ".kk.", ".kk."], [".kkk", ".k.k", "kk.k", "kkkk"]];
const stacked = () => matchMedia("(max-width: 700px)").matches;

function taipei() {
  const now = new Date(Date.now() + 8 * 3600e3);   // 台灣固定 UTC+8，沒有日光節約時間
  /* 本機預覽可以指定台灣幾點，例如 ?hour=22 或 ?hour=17.5 */
  const q = location.hostname === "localhost" && new URLSearchParams(location.search).get("hour");
  const hour = q ? Number(q) : now.getUTCHours() + now.getUTCMinutes() / 60;
  const pad2 = (v) => String(Math.floor(v)).padStart(2, "0");
  const day = Math.floor((now - Date.UTC(now.getUTCFullYear(), 0, 0)) / 864e5);
  return { hour, text: pad2(hour) + ":" + pad2(hour * 60 % 60 + 1e-6), ...sunTimes(day) };
}

const pen = (canvas) => {
  const ctx = canvas.getContext("2d");
  return (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
};
function paintStudio() {
  const now = taipei(), part = studio.part = dayPart(now), pose = catPose(part);
  $("studio-clock").textContent = T.studio.clock.replace("{t}", now.text) + T.studio.times[part];
  const left = pen($("room-0")), right = pen($("room-1"));
  drawLeftRoom(left, part);
  drawRightRoom(right, part);
  drawVinyl(left, studio.tick, playing());
  if (playing()) for (let i = 0; i < 2; i++) { const up = (studio.tick + i * 3) % 6; drawSprite(left, NOTES[i], 60 + i * 9 + up % 2, 54 - up * 3, { k: i ? "#f2c14e" : "#7cc9b7" }); }
  const fx = studio.fx;
  if (fx?.kind === "fire") for (const [x, y, c] of sparks(fx.n)) if (x !== 21 && y !== 9) left(60 + x, 42 - y, 1, 1, c);
  if (fx?.kind === "breath") { const len = breathOf(fx.n), h = 3 + fx.n % 2; right(31 - len, 47, len, h, "#4fb8e0"); right(31 - len, 48, len, 1, "#e8fbff"); }
  const C = studio.cat;
  drawCat(C.flip ? (x, y, w, h, c) => left(C.x * 2 + 20 - x - w, y, w, h, c) : left, C.x, 88, C.run ? "run" + C.step % 2 : pose, studio.tick);
  /* 會動的小地方：咖啡熱氣、機櫃燈號、螢幕游標 */
  const t = studio.tick;
  for (let i = 0; i < 3; i++) left(136 + ((t + i) % 2) + i, 49 - ((t + i * 2) % 4) * 2, 1, 1, "#d8ccd8");
  for (let i = 0; i < 4; i++) for (let k = 0; k < 5; k++) if ((t * 3 + i * 5 + k * 7) % 4 === 0) right(25 + k * 2, 63 + i * 6, 1, 1, k === 4 ? "#e2733d" : "#62b8a5");
  if (t % 2) right(65, 57, 2, 1, "#f3e4c8");
  studio.solid?.live({ part, tick: t, playing: playing(), mood: pose, fx });
}

function placeHero() {
  const h = $("studio-hero");
  h.style.setProperty("--x", studio.x - 12);
  h.style.setProperty("--y", studio.y + 78);
}
function studioHero() {
  if (!studio.on) return;
  drawHero($("studio-hero"), studio.frame, heroLook);
  studio.solid?.setHero();
}
const spotPos = (s) => (stacked() ? { x: s.stand, y: s.room * ROOM_H } : { x: s.room * ROOM_W + s.stand, y: 0 });

function walkTo(spot, done) {
  if (studio.is3d) {
    if (spot.show) studio.at = spot;
    studio.solid.walk(spot.id, (f) => { studio.frame = f; studioHero(); if (f) SOUND.step(); }, done);
    return;
  }
  const to = spotPos(spot), hero = $("studio-hero");
  if (spot.show) studio.at = spot;
  studio.walk?.kill();
  const arrive = () => {
    Object.assign(studio, to, { frame: 0, walk: null });
    hero.style.transform = "";
    hero.style.opacity = 1;   /* 換樓層淡出到一半又點了別的，要恢復 */
    placeHero(); studioHero(); done?.();
  };
  const far = Math.abs(to.x - studio.x);
  if (!hasGsap || reduceMotion || (far < 1 && to.y === studio.y)) return arrive();
  /* 手機的兩間房是上下樓：先淡出，再出現在另一層 */
  if (to.y !== studio.y) {
    studio.walk = gsap.timeline({ onComplete: arrive })
      .to(hero, { opacity: 0, duration: 0.15, ease: "steps(3)" })
      .add(() => { Object.assign(studio, to); placeHero(); })
      .to(hero, { opacity: 1, duration: 0.15, ease: "steps(3)" });
    return;
  }
  hero.style.opacity = 1;
  hero.style.transform = to.x < studio.x ? "scaleX(-1)" : "";
  studio.walk = gsap.to(studio, {
    x: to.x, duration: Math.min(1.1, 0.25 + far / 200), ease: "none", onComplete: arrive,
    onUpdate: () => {
      const f = Math.floor(studio.x / 7) % 2;
      if (f !== studio.frame) { studio.frame = f; studioHero(); if (f) SOUND.step(); }
      placeHero();
    },
  });
}

function sayStudio(id) {
  studio.line = id;
  const S = T.studio, now = taipei();
  $("studio-line").textContent = S.lines[id === "books" && NEWS.length ? "booksNews" : id].replace("{m}", S.records[Music.id] || "").replace("{t}", now.text).replace("{part}", S.parts[dayPart(now)]);
}

/* 貓的作息，單位是 0.6 秒。白天多半坐著，偶爾打哈欠、伸懶腰、捲起來睡一下；晚上大多在睡 */
const cat = { pose: "", left: 0, plan: [], part: "" };
function catTick(now) {
  if (!now && --cat.left > 0) return;
  const some = (a, b) => a + Math.floor(Math.random() * (b - a)), nap = Math.random();
  if (!cat.plan.length) {
    if (studio.part === "night") cat.plan = [["curl", some(40, 80)], ["yawn", 3], ["stretch", 5], ["sleep", some(25, 45)], ["yawn", 3]];
    else cat.plan = [["sit", some(8, 16)], ...(nap < 0.4 ? [["yawn", 3]] : nap < 0.75 ? [["stretch", 5]] : [["yawn", 3], ["curl", some(20, 40)], ["stretch", 5]])];
  }
  [cat.pose, cat.left] = cat.plan.shift();
}
function catPose(part) {
  if (part !== cat.part) { cat.part = part; cat.plan = []; catTick(true); }
  return cat.pose === "yawn" && cat.left !== 2 ? "yawn0" : cat.pose;   // 嘴巴先半開、張大、再收起來
}
/* 點貓：跑到房間裡的下一個地方坐下，三個地方輪流 */
studio.cat = { x: 94, flip: false, run: 0, step: 0, to: 0 };
const CAT_FLAT = [94, 22, 132];
function moveCat(to) {
  const C = studio.cat, x = CAT_FLAT[to];
  const arrive = () => { C.run = clearInterval(C.run) || 0; Object.assign(C, { x, flip: false }); cat.plan = [["sit", 13]]; catTick(true); placeCat(); paintStudio(); };
  clearInterval(C.run);
  C.to = to;
  studio.solid?.runCat(to);
  if (reduceMotion || studio.is3d) return arrive();
  C.flip = x > C.x;
  C.run = setInterval(() => {
    C.step++;
    C.x += Math.sign(x - C.x) * Math.min(9, Math.abs(x - C.x));
    if (C.x === x) arrive(); else { placeCat(); paintStudio(); }
  }, 80);
}
/* 平面版的按鈕跟著貓走 */
function placeCat() {
  const b = $("rooms").querySelector('[data-id="cat"]'), C = studio.cat;
  if (b) b.style.left = (C.x - 1) / ROOM_W * 100 + "%";
}
function scareCat() {
  moveCat((studio.cat.to + 1) % 3);
  beep(880, 0.07, 0, 0.04); beep(1250, 0.09, 0.07, 0.04); beep(760, 0.12, 0.16, 0.03);
}

/* ===== 房間裡的彩蛋 ===== */
/* 播一段動畫，每格 0.11 秒；要求減少動態時只停在一格 */
function playFx(kind, frames, still) {
  clearInterval(studio.fx?.timer);
  const fx = studio.fx = { kind, n: reduceMotion ? still : 0 };
  $("studio").classList.toggle("fx-fire", kind === "fire");
  const end = () => { clearInterval(fx.timer); $("studio").classList.remove("fx-fire"); if (studio.fx === fx) studio.fx = null; paintStudio(); };
  fx.timer = reduceMotion ? setTimeout(end, 4000) : setInterval(() => { if (++fx.n > frames) end(); else paintStudio(); }, 110);
  paintStudio();
}
/* 窗外煙火：[開始的格數, x, 高度, 顏色]，座標是窗戶裡的天空，寬 42、高 26 */
const BURSTS = [[0, 10, 16, "#f2c14e"], [6, 31, 19, "#e2733d"], [11, 20, 21, "#7cc9b7"], [17, 7, 20, "#f2a0b0"], [22, 35, 14, "#f2c14e"], [28, 14, 14, "#7cc9b7"], [31, 27, 20, "#e2733d"], [34, 20, 18, "#f3e4c8"]];
function sparks(n) {
  const out = [], put = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && x < 42 && y >= 0 && y < 26) out.push([x, y, c]); };
  for (const [from, x, y, c] of BURSTS) {
    const age = n - from;
    if (age < 0 || age > 17) continue;
    if (age < 5) { put(x, y * age / 5, "#f3e4c8"); put(x, y * age / 5 - 1, c); continue; }
    const r = Math.min(age - 4, 7) * 0.95, drop = Math.max(0, age - 10) * 0.4;
    for (let k = 0; k < 12; k++) {
      if (age > 12 && (k + age) % 2) continue;   // 熄滅前一閃一閃
      const a = k * Math.PI / 6;
      put(x + Math.cos(a) * r, y + Math.sin(a) * r - drop, c);
      if (age < 11 && k % 2) put(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5, "#f3e4c8");
    }
  }
  return out;
}
function fireworks() {
  playFx("fire", 52, 22);
  sayStudio("fireworks");
  for (const [from] of BURSTS) { beep(300, 0.3, from * 0.11, 0.015); beep(90, 0.25, (from + 5) * 0.11, 0.05); }
}
/* 哥吉拉噴火：往左掃過另外兩隻 */
const breathOf = (n) => (n < 18 ? Math.min(31, n * 6) : Math.max(0, 31 - (n - 18) * 8));
function godzilla() {
  playFx("breath", 22, 6);
  sayStudio("godzilla");
  moveCat((studio.cat.to + 1) % 3);
  for (let i = 0; i < 12; i++) beep(70 + (i % 3) * 25, 0.18, i * 0.15, 0.05);
  if (reduceMotion) return;
  for (const box of [$("rooms"), $("room3d")]) {
    box.classList.add("shake");
    setTimeout(() => box.classList.remove("shake"), 2000);
  }
}
/* 連點窗外五下，或照皮古蒙、布斯卡、哥吉拉的順序點。有觸發就回傳 true，不說平常那句話 */
const egg = { taps: 0, last: 0, toy: 0 };
function tryEgg(id, toy) {
  if (id === "window") {
    egg.taps = Date.now() - egg.last < 3000 ? egg.taps + 1 : 1;
    egg.last = Date.now();
    if (egg.taps < 5) return false;
    egg.taps = 0;
    if (studio.part === "night") fireworks(); else sayStudio("tooEarly");
    return true;
  }
  if (id === "toys" && toy >= 0) {
    egg.toy = toy === egg.toy ? egg.toy + 1 : Number(toy === 0);
    if (egg.toy === 2) { sayStudio("toysNext"); return true; }
    if (egg.toy === 3) { egg.toy = 0; godzilla(); return true; }
  }
  return false;
}
/* 平面版點到的是第幾隻公仔；點在櫃子或用鍵盤按都不算 */
function toyAt(e, box) {
  const r = box.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 30, y = (e.clientY - r.top) / r.height * 41;
  return e.detail && y < 12 ? Math.max(0, Math.min(2, Math.floor((x - 1) / 9))) : -1;
}

/* 唱機和薩克斯風：聲音在 music.js。房間只負責讓唱片轉、冒音符 */
const playing = () => Music.on;
Music.onChange(() => {
  if (!studio.on) return;
  paintStudio();
  if (["vinyl", "vinylOff"].includes(studio.line)) sayStudio(playing() ? "vinyl" : "vinylOff");
});

function visit(spot, toy = -1) {
  if (spot.act) spot.act();
  if (!tryEgg(spot.id, toy)) sayStudio(spot.id === "sax" && playing() ? "saxJam" : spot.id === "vinyl" && !playing() ? "vinylOff" : spot.id);
  if (!spot.act) SOUND.pick();
  clearTimeout(studio.due);
  studio.next = spot.show ? spot : null;
  if (!spot.stand) return;
  /* 走到就打開；路遠的話不讓人等，半秒後先打開，角色在後面繼續走 */
  const arrive = () => {
    if (studio.next !== spot) return;
    clearTimeout(studio.due);
    studio.next = null;
    openWin(spot);
  };
  if (spot.show) studio.due = setTimeout(arrive, 550);
  walkTo(spot, arrive);
}

/* 房間視窗：面板平常藏在頁面裡，打開時搬進視窗，關掉搬回原位。
   房間本身就是選單，所以視窗裡不放分頁，也不再疊第二個視窗：只有標題、內容、一個連到完整頁面的連結 */
const PAGES = { works: "projects.html", loot: "work.html", gear: "work.html", about: "about.html", books: "notes.html" };
const homes = new Map();
const panelsOf = (spot) => [...homes.keys()].filter((p) => p.dataset.room === spot.show);
const sendHome = () => { for (const p of $("win-body").querySelectorAll("[data-room]")) homes.get(p).after(p); };

function openWin(spot) {
  const panels = panelsOf(spot);
  if (panels.every((p) => p.hidden)) return;
  sendHome();
  $("win-body").append(...panels);
  $("win").dataset.id = spot.id;
  renderWin();
  if (!$("win").open) $("win").showModal();
  $("win-body").scrollTop = 0;
}
function renderWin() {
  const id = $("win").dataset.id, name = $("win-body").querySelector("[data-sec]");
  if (!name) return;   // 視窗關著，面板已經搬回原位
  /* 標題用第一塊面板的名稱，那塊面板自己的標題由 site.css 藏起來 */
  $("win-title").textContent = name.textContent;
  $("win-close").setAttribute("aria-label", T.ui.close);
  $("win-more").textContent = T.more;
  $("win-more").href = PAGES[id];
}
function initWin() {
  for (const p of document.querySelectorAll(".after [data-room]")) {
    const mark = document.createComment(p.dataset.room);
    p.before(mark);
    homes.set(p, mark);
  }
  $("win-close").addEventListener("click", () => $("win").close());
  $("win").addEventListener("click", (e) => { if (e.target === $("win")) $("win").close(); });
  $("win").addEventListener("close", sendHome);
}

/* 切換語言時由 home.js 呼叫 */
function renderStudio() {
  if (!studio.on) return;
  const S = T.studio;
  $("studio-title").textContent = S.title;
  $("studio").querySelectorAll(".spot-btn").forEach((b) => { b.firstChild.textContent = S.spots[b.dataset.id]; });
  sayStudio(studio.line);
  renderWin();
  $("turn-hint").textContent = S.hint;
  for (const [id, text, arrow] of [["turn-left", S.left, "◀"], ["turn-right", S.right, "▶"]]) { $(id).textContent = arrow; $(id).setAttribute("aria-label", text); }
}

/* 訪客看到的是 3D 版；瀏覽器不支援或中途出錯時，才自動換成平面版 */
function initSolid() {
  if (typeof createRoom3D !== "function") return;
  const buttons = {};
  for (const s of SPOTS) {
    const b = buttons[s.id] = el("button", null, "spot-btn tag3d");
    b.type = "button";
    b.dataset.id = s.id;
    if (s.show) b.setAttribute("aria-haspopup", "dialog");
    if (s.quiet) b.classList.add("quiet");
    b.append(el("span"));
    b.addEventListener("click", () => visit(s));
  }
  try {
    studio.solid = createRoom3D({ canvas: $("room3d-canvas"), buttons, heroCanvas: $("studio-hero"), onPick: (id, toy) => visit(SPOTS.find((s) => s.id === id), toy) });
  } catch { studio.solid = null; }
  if (!studio.solid) return;
  $("tags3d").append(...Object.values(buttons));
  const use = (on) => {
    studio.is3d = on;
    $("room3d").hidden = !on;
    $("rooms").hidden = on;
    studio.solid.show(on);
    if (!on) { studio.walk?.kill(); Object.assign(studio, spotPos(studio.at)); placeHero(); }
  };
  use(true);
  studio.solid.onLost = () => use(false);
  $("turn-left").addEventListener("click", () => studio.solid.turn(-1));
  $("turn-right").addEventListener("click", () => studio.solid.turn(1));
}

function initStudio() {
  studio.on = true;
  $("studio").hidden = false;
  document.body.classList.add("studio-on");
  initWin();

  for (const s of SPOTS) {
    const b = el("button", null, "spot-btn");
    b.type = "button";
    b.dataset.id = s.id;
    if (s.show) b.setAttribute("aria-haspopup", "dialog");
    const [x, y, w, h] = s.box;
    b.style.cssText = `left:${x / ROOM_W * 100}%;top:${y / ROOM_H * 100}%;width:${w / ROOM_W * 100}%;height:${h / ROOM_H * 100}%`;
    b.append(el("span"));
    if (s.label) b.firstChild.style.top = s.label + "%";
    if (s.quiet) b.classList.add("quiet");
    b.addEventListener("click", (e) => visit(s, s.id === "toys" ? toyAt(e, b) : -1));
    $("room-" + s.room).parentNode.append(b);
  }
  Object.assign(studio, spotPos(studio.at));
  placeHero();
  initSolid();
  studioHero(); paintStudio(); renderStudio();
  matchMedia("(max-width: 700px)").addEventListener("change", () => { studio.walk?.kill(); Object.assign(studio, spotPos(studio.at)); placeHero(); });

  let seen = false;
  new IntersectionObserver((list) => { seen = list.at(-1).isIntersecting; }).observe($("studio"));
  setInterval(() => {
    if (!seen || document.hidden) return;
    if (!reduceMotion) { studio.tick++; catTick(); }
    if (!reduceMotion || dayPart(taipei()) !== studio.part) paintStudio();
  }, 600);
}
