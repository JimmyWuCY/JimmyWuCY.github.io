/* 所有頁面共用：小工具、像素角色與節日服裝、音效、打字效果、依語言填內容。
   順序：nav.js（在 head）→ data.js → site.js → 各頁自己的程式。 */

const $ = (id) => document.getElementById(id);
const el = (tag, text, cls) => {
  const n = document.createElement(tag);
  if (text != null) n.textContent = text;
  if (cls) n.className = cls;
  return n;
};
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
/* 有些頁面不載入動畫程式，沒有就直接顯示結果 */
const hasGsap = !!window.gsap;


/* 像素角色 24×24：每個字元一格，對應 COLORS 的顏色；兩個走路影格只差在腳 */
const BODY = [
  ".........hhhhhhhhh......",
  ".......hhhHHHHHhhhh.....",
  "......hhHHhhhhhHHhhh....",
  "......hHhhhHHHHhhhhh....",
  "......hhhHHhhhhhhhhh....",
  "......hhhsssssssssss....",
  "......hggggggsggggg.....",
  "......hgglllgsglllg.....",
  "......sgglelggglelg.....",
  "......ssglllgsglllg.....",
  "......Sssgggsssgggs.....",
  ".......sssssmsssmss.....",
  "........sssssmmmsss.....",
  ".........Sssssssss......",
  ".....wwwwwSSSSwwwww.CCCC",
  "...wwwwwwwwwwwwwwww.cccc",
  "...wwwwwwwwwwwwwwWw.kkkk",
  "...wwwWwwwwwwwwwwWssskkk",
  "...sssWwwwwwwwwwwWsssskk",
  "...sssWwwwwwwwwww...ccc.",
];
const LEGS = [
  [
    "......pppppppppppp......",
    "......pppppPPppppp......",
    "......ppppp..ppppp......",
    ".....bbbbbb..bbbbbb.....",
  ],
  [
    "......pppppppppppp......",
    ".......pppppPpppp.......",
    ".......ppppPPppp........",
    "......bbbbbbbbbbb.......",
  ],
];
const COLORS = { h: "#2b2838", H: "#5f5b7a", s: "#f6d9bd", S: "#dcb394", g: "#15101a", l: "#fdebd6", e: "#15101a", m: "#b5654f", w: "#fbf3e2", W: "#cfc2ae", p: "#4f7cac", P: "#38597f", b: "#e8dcc8", C: "#b39f95", c: "#fbf3e2", k: "#a5683b" };
/* 任務櫃檯的 NPC：戴帽子的公會職員 */
const NPC = [
  "........................",
  "........vvvvvvvv........",
  "......vvvvvvvvvvvv......",
  ".....vvvvvvvvvvvvvv.....",
  "....yyyyyyyyyyyyyyyy....",
  "......hhhhhhhhhhhh......",
  "......hssssssssssh......",
  "......hssssssssssh......",
  "......ssessssessss......",
  "......ssessssessss......",
  "......ssssssssssss......",
  "......shhhhhhhhsss......",
  ".......shhmmhhsss.......",
  "........ssssssss........",
  "......wwwwyywwwwww......",
  ".....wwvvwyywvvwwww.....",
  ".....wwvvvwwvvvwwww.....",
  ".....wwvvvyvvvvwwww.....",
  ".....wwvvvvvvvvwwww.....",
  ".....ssvvvyvvvvssss.....",
  ".....sspppppppppsss.....",
  ".......pppppppppp.......",
  ".......pppp..pppp.......",
  "......bbbbb..bbbbb......",
];
const NPC_COLORS = { v: "#3f8f80", y: "#f2c14e", h: "#cbbdb6", s: "#e8b48c", e: "#241a29", m: "#a5563f", w: "#f3e4c8", p: "#5a3b48", b: "#a5683b" };
function drawRows(canvas, rows, colors) {
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, 24, 24);
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (colors[ch]) { ctx.fillStyle = colors[ch]; ctx.fillRect(x, y, 1, 1); }
  }));
}
/* 節日服裝：用訪客當地的日期，從上往下找第一個符合的（期間重疊時，排前面的優先）。
   rows 只寫要換掉的那幾列，colors 只寫要改或新增的顏色。
   本機預覽可以指定日期，例如 http://localhost:4173/?date=12-25 或 ?date=2027-02-06 */
const day = (m, n) => (d) => d.getMonth() + 1 === m && d.getDate() === n;
const span = (m, a, b) => (d) => d.getMonth() + 1 === m && d.getDate() >= a && d.getDate() <= b;
/* 農曆節日的國曆日期，抄自香港天文台對照表，2036 年後要補。
   不用瀏覽器內建的農曆換算：它把 2027 和 2030 年的初一算錯一天。 */
const LUNAR = {
  newYear: ["2027-02-06", "2028-01-26", "2029-02-13", "2030-02-03", "2031-01-23", "2032-02-11", "2033-01-31", "2034-02-19", "2035-02-08", "2036-01-28"],
  dragonBoat: ["2027-06-09", "2028-05-28", "2029-06-16", "2030-06-05", "2031-06-24", "2032-06-12", "2033-06-01", "2034-06-20", "2035-06-10", "2036-05-30"],
  midAutumn: ["2027-09-15", "2028-10-03", "2029-09-22", "2030-09-12", "2031-10-01", "2032-09-19", "2033-09-08", "2034-09-27", "2035-09-16", "2036-10-04"],
};
const near = (dates, before, after) => (d) => dates.some((s) => {
  const [y, m, n] = s.split("-").map(Number);
  return d >= new Date(y, m - 1, n - before, 12) && d <= new Date(y, m - 1, n + after, 12);
});
const COSTUMES = [
  { id: "birthday", when: day(9, 18), // 生日
    rows: {
      0: ".......y....yy....y.....",
      1: ".......yyy.yyyy.yyy.....",
      2: ".......yjyytyyjyyty.....",
      11: ".......sssssmsssmss..x..",
      12: "........sssssmmmsss..f..",
      13: ".........Sssssssss...f..",
      14: ".....wwwwwSSSSwwwwwiiiii",
      15: "...wwwwwwwwyywwwwwwiuiui",
      16: "...wwwwwwyyyyyywwWwuuuuu",
      17: "...wwwWwwwyyyywwwWssssss",
      18: "...sssWwwwywwywwwWss....",
      19: "...sssWwwwwwwwwww.......",
    },
    colors: { y: "#f2c14e", j: "#e2483d", t: "#62b8a5", x: "#e2733d", f: "#fbf3e2", i: "#f2a0b0", u: "#e8c48a", w: "#3f7fb0", W: "#2c5c85" },
    npcRows: {
      0: "...........yy...........",
      1: "..........AABB..........",
      2: ".........BAABBA.........",
      3: "........BBAABBAA........",
      4: ".......hhhhhhhhhh.......",
    },
    npcColors: { A: "#e2733d", B: "#62b8a5" },
  },
  { id: "coder", when: (d) => d.getTime() === new Date(d.getFullYear(), 0, 256, 12).getTime(), // 工程師日：一年的第 256 天
    rows: {
      0: "........ttttttttttt.....",
      1: "......tthhHHHHHhhhh.....",
      2: ".....thhHHhhhhhHHhhh....",
      3: ".....thHhhhHHHHhhhhh....",
      4: ".....thhhHHhhhhhhhhh....",
      5: ".....thhhsssssssssss....",
      6: "....TTTggggggsggggg.....",
      7: "....TtTTglllgsglllg.....",
      8: "....TtTTglelggglelg.....",
      9: "....TtTTglllgsglllg.....",
      10: "....TTTssgggsssgggsCCCCC",
      11: ".......sssssmsssmss.cccc",
      12: "........sssssmmmsss.cccc",
      13: ".......wwSssssssssw.kkkk",
      14: ".....wwwwWSSSSWwwww.kkkk",
      15: "...wwwwwwwfwwfwwwww.kkkk",
      16: "...wwwwwwwfwwfwwwWw.kkkk",
      17: "...wwwWwwwwwwwwwwWwwskkk",
      18: "...wwwWwwWWWWWWwwWwwsscc",
      19: "...sssWwwWwwwwWww...cccc",
    },
    colors: { t: "#62b8a5", T: "#3f8f80", w: "#5f7296", W: "#435270", f: "#fbf3e2" },
  },
  { id: "newyear", when: (d) => day(12, 31)(d) || day(1, 1)(d), // 跨年
    rows: {
      0: "............yy..........",
      1: "...........AABB.........",
      2: "..........BAABBA........",
      3: "......hHhBBAABBAAhhh....",
      13: ".........Sssssssss...qq.",
      14: ".....wwwwwSSSSwwwww..uu.",
      15: "...wwwwwwwwwwwwwwww..uU.",
      16: "...wwwwwwwwwwwwwwWw..Uu.",
      17: "...wwwWwwwwwwwwwwWsssq..",
      18: "...sssWwwwwwwwwwwWsssq..",
      19: "...sssWwwwwwwwwww...qqq.",
    },
    colors: { y: "#f2c14e", A: "#e2733d", B: "#62b8a5", q: "#cfe6ea", u: "#f2c14e", U: "#fbf3e2", w: "#3a3346", W: "#241a29" },
    npcRows: {
      0: "...........yy...........",
      1: "..........AABB..........",
      2: ".........BAABBA.........",
      3: "........BBAABBAA........",
      4: ".......hhhhhhhhhh.......",
    },
    npcColors: { A: "#e2733d", B: "#62b8a5" },
  },
  { id: "cny", when: near(LUNAR.newYear, 6, 4), // 農曆新年：除夕前五天～初五
    rows: {
      13: ".........Sssssssss..nnnn",
      14: ".....wwwwyyyyyywwww.nnnn",
      15: "...wwwwwwwwyywwwwww.nyyn",
      16: "...wwwwwwwwwwwwwwWw.nyyn",
      17: "...wwwWwwwyyyywwwWwwsnnn",
      18: "...wwwWwwwwwwwwwwWwwssnn",
      19: "...sssWwwwyyyywww...nnnn",
    },
    colors: { w: "#c93a3a", W: "#8f2b2b", y: "#f2c14e", n: "#e8503f" },
    npcColors: { v: "#c93a3a" },
  },
  { id: "dragon", when: near(LUNAR.dragonBoat, 5, 0), // 端午：前五天～當天
    rows: {
      0: "...........dd...........",
      1: ".........dDDddd.........",
      2: "......dDDddddddddd......",
      3: "...dDDdddddddddddddddd..",
      13: ".........Sssssssss...z..",
      14: ".....wwwwwSSSSwwwww.zzz.",
      15: "...wwwwwwwwwwwwwwww.zZz.",
      16: "...wwwwwwwwwwwwwwWw.ffff",
      17: "...wwwWwwwwwwwwwwWssszzz",
      18: "...sssWwwwwwwwwwwWssszzz",
      19: "...sssWwwwwwwwwww.......",
    },
    colors: { d: "#d9b56a", D: "#efd596", z: "#5f8f4a", Z: "#8fb86a", f: "#fbf3e2", w: "#62b8a5", W: "#3f8f80" },
  },
  { id: "moon", when: near(LUNAR.midAutumn, 5, 0), // 中秋：前五天～當天
    rows: {
      0: "...........OOO..........",
      1: "........oooQQooooo......",
      2: "......ooQQoooooooooo....",
      3: ".....oooooooooooooooo...",
      4: ".....ooohhooohhooohoo...",
      5: ".....fohhsofsssofssso...",
    },
    colors: { o: "#9cc24a", O: "#5f8f3a", Q: "#cfe38a", f: "#fbf3e2" },
  },
  { id: "halloween", when: span(10, 27, 31), // 萬聖節
    rows: {
      0: "........vvvv............",
      1: ".........vVvvv..........",
      2: "........vVvvvvvv........",
      3: "........nnnnnnnnnn......",
      4: "...vvvvvvvvvvvvvvvvvvvv.",
      14: ".....vvvvnnnnnvvvvw.sss.",
      15: "...vvvvwwwwwwwwwvvvvq.q.",
      16: "...vvvvwwwwwwwwwvvwnnnnn",
      17: "...vvvvwwwwwwwwwvvsnenen",
      18: "...vvvvwwwwwwwwwvvsnnnnn",
      19: "..vvvvvwwwwwwwwvvv.neeen",
    },
    colors: { v: "#7a5aa8", V: "#a184cf", n: "#e2733d", q: "#b39f95", w: "#3a3346", W: "#241a29" },
    npcColors: { v: "#7a5aa8", y: "#e2733d" },
  },
  { id: "xmas", when: span(12, 20, 25), // 聖誕
    rows: {
      0: ".......rrrrrrrr.........",
      1: ".....rrrrrrrrrrrr.......",
      2: "....rrrRRrrrrrrrrrr.....",
      3: "...rrrffffffffffffff....",
      4: "...rr.ffffffffffffff....",
      5: "..fff.hhhsssssssssss....",
      6: "..fff.hggggggsggggg.....",
      7: "..fff.hgglllgsglllg.....",
      14: ".....wwwwwSSSSwwwww.CCCC",
      16: "...wwwwwfwwwfwwwfWw.kkkk",
      17: "...wwwWfwfwfwfwfwWwwskkk",
      18: "...wwwWwwwfwwwfwwWwwsskk",
      19: "...sssWwwwwwwwwww...ccc.",
    },
    colors: { r: "#c93a3a", R: "#e8665a", f: "#fbf3e2", w: "#c93a3a", W: "#8f2b2b", k: "#3f8f5f" },
    npcRows: {
      0: "........rrrrrrrr........",
      1: "......rrrrrrrrrrrr......",
      2: ".....rrrrrrrrrrrrrrr....",
      3: ".....ffffffffffffffrrr..",
      4: ".....ffffffffffffff.rr..",
      5: "......hhhhhhhhhhhh.fff..",
      6: "......hssssssssssh.fff..",
      7: "......hssssssssssh.fff..",
    },
    npcColors: { v: "#c93a3a", y: "#fbf3e2", r: "#c93a3a", f: "#fbf3e2" },
  },
];
function today() {
  const q = location.hostname === "localhost" && /^(?:(\d{4})-)?(\d{1,2})-(\d{1,2})$/.exec(new URLSearchParams(location.search).get("date") || "");
  const d = new Date();
  return q ? new Date(q[1] || d.getFullYear(), q[2] - 1, q[3], 12) : new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12);
}
const costume = COSTUMES.find((c) => c.when(today()));
const patch = (rows, changed = {}) => rows.map((row, y) => changed[y] || row);
const LOOK = { body: patch(BODY, costume?.rows), colors: { ...COLORS, ...costume?.colors } };
const drawHero = (canvas, frame, look = LOOK) => drawRows(canvas, [...look.body, ...LEGS[frame]], look.colors);
const drawNpc = (canvas) => drawRows(canvas, patch(NPC, costume?.npcRows), { ...NPC_COLORS, ...costume?.npcColors });
for (const c of document.querySelectorAll("[data-npc]")) drawNpc(c);

/* 8-bit 音效：預設關閉，按「音效」才會發聲（只有首頁和經歷頁有這顆按鈕） */
let sfx = false, actx = null;
function beep(freq, dur = 0.08, delay = 0, vol = 0.05) {
  if (!sfx) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const t = actx.currentTime + delay;
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = "square";
    o.frequency.value = freq;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(actx.destination);
    o.start(t);
    o.stop(t + dur);
  } catch {}
}
const SOUND = {
  step:  () => beep(140, 0.04, 0, 0.02),
  pick:  () => beep(440, 0.05),
  item:  () => [523, 659, 784].forEach((f, i) => beep(f, 0.09, i * 0.08)),
  coin:  () => { beep(988, 0.06); beep(1319, 0.14, 0.06); },
  clear: () => [523, 659, 784, 1047].forEach((f, i) => beep(f, 0.14, i * 0.12)),
};
const showSound = () => { if ($("sfx")) { $("sfx").textContent = T.sound[Number(sfx)]; $("sfx").setAttribute("aria-pressed", String(sfx)); } };
$("sfx")?.addEventListener("click", () => {
  sfx = !sfx;
  showSound();
  SOUND.pick();
});

/* 對話框打字效果（沒有 GSAP 就直接顯示） */
/* 一律用 textContent 寫入：AI 的答案是不可信的文字，不能讓它被當成 HTML 解析
   （GSAP TextPlugin 會解析 HTML，所以這裡不用它）。 */
const typing = new WeakMap();
function say(text, line = $("line")) {
  typing.get(line)?.kill();
  if (!hasGsap || reduceMotion) { line.textContent = text; return; }
  const chars = [...text];
  const at = { n: 0 };
  line.textContent = "";
  typing.set(line, gsap.to(at, {
    n: chars.length, duration: Math.min(1.6, chars.length * 0.03), ease: "none",
    onUpdate: () => { line.textContent = chars.slice(0, Math.round(at.n)).join(""); },
    onComplete: () => { line.textContent = text; },
  }));
}

/* ===== 依語言畫出內容 =====
   每一頁只放自己需要的容器，這裡看到有的才填；onRender 讓各頁加自己的部分。 */
let T = SITE.en;
let stages = [];           // 由舊到新
let items = [];            // 前 stages.length 個是各份工作的成果，之後是帶團隊做的產品
const hooks = [];
const onRender = (fn) => { hooks.push(fn); fn(); };
const fill = (id, make) => { const box = $(id); if (box) box.replaceChildren(...make(box)); };
const listItem = (...nodes) => { const li = el("li"); li.append(...nodes); return li; };
const extLink = (href, cls) => { const a = el("a", null, cls); a.href = href; if (/^https?:/.test(href)) { a.target = "_blank"; a.rel = "noopener"; } return a; };
const picture = (p) => { const img = el("img"); [img.src, img.width, img.height] = p.img; img.alt = ""; return img; };

/* 道具卡（經歷頁的闖關用） */
function openItem(item) {
  $("item-tag").textContent = item.tag;
  $("item-name").textContent = item.name;
  $("item-from").textContent = "◆ " + item.from;
  $("item-lines").replaceChildren(...item.lines.map((t) => el("li", t)));
  const dlg = $("item");
  if (dlg.showModal) { if (!dlg.open) dlg.showModal(); } else dlg.setAttribute("open", "");
}
$("item-close")?.addEventListener("click", () => $("item").close ? $("item").close() : $("item").removeAttribute("open"));
$("item")?.addEventListener("click", (e) => { if (e.target === $("item") && $("item").close) $("item").close(); });

const bookCard = (href, small, x) => {
  const a = el("a");
  a.href = href;
  a.append(el("small", small), el("span", x.title, "name"), el("span", x.text));
  return listItem(a);
};
function renderNews() {
  if (!$("news-panel")) return;
  const lang = T === SITE.zh ? "zh" : "en";
  $("news-panel").hidden = !NEWS.length;
  $("news-all").textContent = T.newsAll;
  fill("news", () => NEWS.map((n) => bookCard("news/" + n.date + ".html", n.date + " · " + n.tag, n[lang])));
}
/* 工作成果：點一下在原地展開，一次只開一個。圖示來自 studio.js，只有首頁有 */
function drawInventory() {
  fill("inv", () => items.map((item, i) => {
    const b = el("button");
    b.type = "button";
    const title = el("span");
    if (typeof ICONS !== "undefined" && ICONS[i]) {
      const icon = el("canvas", null, "icon");
      icon.width = icon.height = 10;
      drawIcon(pen(icon), ICONS[i], 0, 0);
      b.append(icon);
      title.append(item.name);
    } else title.append(el("span", "◆ ", "star"), item.name);
    b.append(title, el("small", item.tag));
    const more = el("div", null, "inv-more"), lines = el("ul");
    more.id = "inv-more-" + i;
    more.hidden = true;
    lines.append(...item.lines.map((t) => el("li", t)));
    more.append(el("p", item.from), lines);
    b.setAttribute("aria-expanded", "false");
    b.setAttribute("aria-controls", more.id);
    b.addEventListener("click", () => {
      const open = more.hidden;
      for (const x of $("inv").querySelectorAll(".inv-more")) x.hidden = true;
      for (const x of $("inv").querySelectorAll("button")) x.setAttribute("aria-expanded", "false");
      more.hidden = !open;
      b.setAttribute("aria-expanded", String(open));
      b.scrollIntoView({ block: "nearest" });
    });
    return listItem(b, more);
  }));
}
function render(lang) {
  T = SITE[lang];
  stages = [...T.log].reverse();
  items = [
    ...stages.map((s, i) => ({ ...s.loot, from: `${T.ui.from} LV${i + 1} · ${s.org}` })),
    ...T.side.map((x) => ({ ...x, from: T.ui.side })),
  ];
  for (const n of document.querySelectorAll("[data-sec]")) n.textContent = T.sec[n.dataset.sec];
  if ($("item")) {
    $("item-close").textContent = T.ui.close;
    if ($("item").open) $("item").close();
  }
  showSound();

  /* 首頁房間視窗裡的面板 */
  fill("bio", () => T.bio.map((p) => el("p", p)));
  fill("log", (box) => {
    const wasOpen = [...box.querySelectorAll("details")].map((d) => d.open);
    return T.log.map((job, i) => {
      const d = el("details"), h = el("h3", job.org + " "), sum = el("summary"), ul = el("ul");
      d.open = wasOpen[i] ?? i === 0;
      h.append(el("span", "· " + job.role));
      sum.append(el("span", job.when, "when"), h);
      ul.append(...job.did.map((x) => el("li", x)));
      d.append(sum, ul);
      return listItem(d);
    });
  });
  drawInventory();
  fill("portals", () => PROJECTS.map((p) => {
    const a = extLink(p.url);
    a.append(picture(p), el("span", p[lang].name, "name"), el("span", p[lang].text));
    if (p[lang].why) a.append(el("span", p[lang].why, "why"));
    a.append(el("small", p.tag));
    return listItem(a);
  }));

  /* 首頁和經歷頁 */
  fill("equip", () => EQUIP.map((e, i) => {
    const li = listItem(el("span", e.slot, "slot"), el("span", e.gear.join(" + "), "gear"), el("span", T.equip[i], "note"));
    if (i === 0) li.className = "main";
    return li;
  }));
  /* 經歷頁 */
  fill("jobs", () => T.log.map((job) => {
    const main = el("div"), ul = el("ul"), li = listItem(el("p", job.when, "when"), main);
    /* 數字成果標成金色，掃一眼就看得到 */
    ul.append(...job.did.map((x) => listItem(...x.split(/(\d+%(?:\s?[–-]\s?\d+%)?)/).map((t, i) => (i % 2 ? el("b", t) : t)))));
    main.append(el("h2", job.org), el("p", job.role, "role"), ul);
    return li;
  }));
  fill("led", () => T.side.map((x) => listItem(el("b", x.name), el("span", x.lines.at(-1)))));   // 第一句三項都一樣，寫在 work.html
  /* 作品頁 */
  fill("cases", () => CASES.map((c) => {
    const x = c[lang], main = el("div"), facts = el("dl");
    main.append(el("h3", x.name), el("small", x.tag), el("p", x.text));
    for (const [name, text] of x.facts) facts.append(el("dt", name), el("dd", text));
    return listItem(main, facts);
  }));
  fill("projects", () => PROJECTS.map((p) => {
    const shot = extLink(p.url, "shot"), text = el("div"), go = extLink(p.url, "go");
    shot.append(picture(p));
    shot.tabIndex = -1;
    shot.setAttribute("aria-hidden", "true");
    go.textContent = T.visit;
    text.append(el("small", p.tag), el("h3", p[lang].name), el("p", p[lang].text));
    if (p[lang].why) text.append(el("p", p[lang].why, "why"));
    text.append(go);
    return listItem(shot, text);
  }));
  /* 首頁和文章頁 */
  fill("library", () => POSTS.map((p) => bookCard(p.url, p.date + (p.draft ? " · DRAFT" : ""), p[lang])));
  renderNews();
  for (const fn of hooks) fn();
}
render(siteLang());
addEventListener("site:lang", () => render(siteLang()));
if ($("news-panel")) fetch("news/latest.json").then((r) => (r.ok ? r.json() : [])).then((list) => {
  NEWS = list.filter((n) => /^\d{4}-\d{2}-\d{2}$/.test(n.date) && n.zh && n.en);
  renderNews();
}).catch(() => {});
