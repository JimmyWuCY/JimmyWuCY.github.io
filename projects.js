/* 作品頁：掌機螢幕裡的內容，和方向鍵、A、B 的操作。3D 掌機在 handheld.js，內容在 data.js。 */
(() => {
/* ===== 插圖，每張 64×40：r(顏色, x, y, 寬, 高) ===== */
const C = { sky: "#4a2f3a", night: "#2a1e30", dark: "#140d18", ink: "#f3e4c8", dim: "#b39f95", rust: "#e2733d", teal: "#62b8a5", gold: "#f2c14e", plum: "#5b465f", blue: "#4f7cac" };
/* 每張 64×40：r(顏色, x, y, 寬, 高) */
const ART = {
  account(r) {
    r(C.sky, 0, 0, 64, 40); r(C.night, 0, 32, 64, 8);
    r(C.dark, 20, 3, 24, 34); r(C.ink, 22, 6, 20, 27); r(C.plum, 30, 34, 4, 2);
    r(C.rust, 22, 6, 20, 5); r(C.ink, 24, 8, 8, 1);
    for (const y of [14, 19]) { r(C.dim, 24, y, 6, 1); r(C.dim, 24, y + 2, 16, 2); }
    r(C.teal, 24, 26, 16, 5); r(C.ink, 29, 28, 1, 1); r(C.ink, 30, 29, 1, 1); r(C.ink, 31, 28, 1, 1); r(C.ink, 32, 27, 1, 1);
    for (const [x, n] of [[50, 5], [8, 3]]) for (let i = 0; i < n; i++) { r(C.dark, x - 1, 32 - i * 3, 9, 3); r(C.gold, x, 32 - i * 3, 7, 2); }
  },
  platform(r) {
    r(C.night, 0, 0, 64, 40);
    for (let i = 0; i < 4; i++) { r(C.dark, 5 + (i % 2) * 10, 8 + (i >> 1) * 13, 9, 11); r(C.plum, 6 + (i % 2) * 10, 9 + (i >> 1) * 13, 7, 9); r(C.dim, 6 + (i % 2) * 10, 9 + (i >> 1) * 13, 7, 2); }
    r(C.gold, 27, 19, 6, 3); r(C.gold, 32, 17, 2, 7); r(C.gold, 34, 19, 2, 3);
    r(C.dark, 38, 6, 24, 28); r(C.ink, 39, 7, 22, 26); r(C.rust, 39, 7, 22, 4); r(C.ink, 41, 8, 2, 2); r(C.ink, 44, 8, 2, 2);
    [C.teal, C.gold, C.blue, C.rust, C.teal, C.gold].forEach((c, i) => r(c, 41 + (i % 3) * 7, i > 2 ? 23 : 14, 5, 7));
  },
  telecom(r) {
    r(C.dark, 0, 0, 64, 40); r(C.night, 2, 2, 60, 36);
    r(C.plum, 6, 7, 22, 10); r(C.plum, 9, 17, 16, 4); r(C.plum, 20, 5, 10, 8); r(C.plum, 13, 21, 5, 3);
    for (const [x, y, c] of [[9, 10, C.teal], [16, 13, C.gold], [23, 8, C.teal], [21, 16, C.rust], [14, 19, C.teal]]) { r(C.dark, x - 1, y - 1, 4, 4); r(c, x, y, 2, 2); }
    r(C.dark, 34, 5, 25, 17); [9, 12, 8, 11, 6, 9, 4, 7].forEach((y, i) => { r(C.teal, 36 + i * 3, 5 + y, 2, 2); r(C.plum, 36 + i * 3, 8 + y, 2, 13 - y); });
    [5, 8, 4, 9, 6, 7, 10, 5, 8, 6, 9, 7].forEach((h, i) => r(i === 6 ? C.rust : C.gold, 6 + i * 4, 36 - h, 3, h)); r(C.teal, 56, 28, 3, 3);
  },
  scoring(r) {
    r(C.sky, 0, 0, 64, 40);
    r(C.dark, 5, 4, 38, 17); r(C.ink, 6, 5, 36, 15); r(C.dark, 11, 21, 5, 2); r(C.ink, 12, 20, 3, 2);
    r(C.dim, 10, 9, 26, 2); r(C.dim, 10, 13, 18, 2);
    r(C.gold, 50, 6, 2, 12); r(C.gold, 45, 11, 12, 2); r(C.gold, 48, 9, 6, 6); r(C.ink, 50, 11, 2, 2);
    for (let i = 0; i < 5; i++) { const x = 7 + i * 11, c = i < 4 ? C.gold : C.plum; r(C.dark, x - 1, 27, 9, 9); r(c, x + 3, 28, 1, 1); r(c, x + 2, 29, 3, 1); r(c, x, 30, 7, 1); r(c, x + 1, 31, 5, 2); r(c, x + 1, 33, 2, 1); r(c, x + 4, 33, 2, 1); r(c, x, 34, 2, 1); r(c, x + 5, 34, 2, 1); }
  },
  legal(r) {
    r(C.night, 0, 0, 64, 40); r(C.plum, 0, 34, 64, 6);
    r(C.gold, 21, 6, 2, 26); r(C.gold, 15, 32, 14, 3); r(C.gold, 8, 9, 28, 2); r(C.gold, 20, 4, 4, 4);
    for (const x of [5, 29]) { r(C.dim, x + 1, 11, 1, 8); r(C.dim, x + 8, 11, 1, 8); r(C.gold, x, 19, 10, 2); r(C.rust, x + 2, 21, 6, 2); }
    r(C.dark, 42, 7, 18, 14); r(C.teal, 43, 8, 16, 12); r(C.teal, 45, 20, 3, 3); r(C.ink, 49, 10, 4, 1); r(C.ink, 52, 11, 1, 3); r(C.ink, 50, 13, 2, 2); r(C.ink, 50, 16, 2, 2);
  },
  contract(r) {
    r(C.sky, 0, 0, 64, 40);
    r(C.dark, 9, 3, 28, 34); r(C.ink, 10, 4, 26, 32); r(C.rust, 13, 7, 12, 2);
    for (let i = 0; i < 4; i++) r(C.dim, 13, 12 + i * 3, i === 3 ? 12 : 20, 1);
    r(C.dim, 13, 32, 18, 1); [[14, 29], [15, 28], [16, 29], [17, 30], [18, 28], [19, 27], [20, 29], [21, 30], [23, 28], [25, 29]].forEach(([x, y]) => r(C.blue, x, y, 1, 2));
    for (let i = 0; i < 8; i++) r(C.gold, 27 + i, 27 - i, 3, 2);
    for (const y of [5, 16, 27]) { r(C.dark, 45, y, 13, 9); r(C.teal, 46, y + 1, 11, 7); r(C.dark, 49, y + 3, 5, 3); } r(C.ink, 51, 14, 1, 2); r(C.ink, 51, 25, 1, 2);
  },
  nft(r) {
    r(C.night, 0, 0, 64, 40);
    r(C.dark, 4, 5, 28, 28); r(C.gold, 5, 6, 26, 26); r(C.blue, 8, 9, 20, 20); r(C.ink, 13, 13, 10, 10); r(C.dark, 15, 16, 2, 2); r(C.dark, 19, 16, 2, 2); r(C.rust, 16, 20, 4, 1); r(C.rust, 12, 11, 12, 3); r(C.teal, 10, 24, 16, 5);
    [4, 7, 11, 16, 23].forEach((h, i) => r(i === 4 ? C.rust : C.teal, 37 + i * 5, 34 - h, 4, h)); r(C.dim, 36, 34, 26, 1);
    r(C.rust, 41, 7, 2, 2); r(C.rust, 45, 7, 2, 2); r(C.rust, 41, 8, 6, 2); r(C.rust, 42, 10, 4, 1); r(C.rust, 43, 11, 2, 1);
  },
};
const drawArt = (key) => {
  const c = el("canvas"), g = c.getContext("2d");
  c.width = 64; c.height = 40; c.setAttribute("aria-hidden", "true");
  ART[key]((color, x, y, w, h) => { g.fillStyle = color; g.fillRect(x, y, w, h); });
  return c;
};

/* ===== 內容 ===== */
const WORDS = {
  zh: { work: "工作上的專案", own: "個人作品", more: "看更多", back: "返回", open: "開啟作品", why: "為什麼做", prev: "上一個", next: "下一個", up: "上", down: "下", replay: "重播", skip: "跳過動畫", list: "作品清單" },
  en: { work: "At work", own: "Personal", more: "More", back: "Back", open: "Open it", why: "Why", prev: "Previous", next: "Next", up: "Up", down: "Down", replay: "Replay", skip: "Skip", list: "Project list" },
};
let W, items = [], at = 0, open = false;
const box = $("handheld"), screen = $("gb-screen"), list = $("gb-list"), view = $("gb-view");
const load = () => {
  const l = siteLang();
  W = WORDS[l];
  items = [
    ...CASES.map((c) => ({ ...c[l], pic: () => drawArt(c.art) })),
    ...PROJECTS.map((p) => ({ name: p[l].name, tag: W.own + " · " + p.tag.split(" · ")[0], hook: p[l].hook, text: p[l].text, facts: p[l].why ? [[W.why, p[l].why]] : [], url: p.url, pic: () => picture(p) })),
  ];
};
function drawList() {
  list.setAttribute("aria-label", W.list);
  list.replaceChildren();
  items.forEach((it, i) => {
    if (i === 0 || i === CASES.length) list.append(el("span", i ? W.own : W.work, "group"));
    const b = el("button");
    b.type = "button";
    b.append(it.pic(), el("span", it.name));
    b.addEventListener("click", (e) => { if (e.detail) b.blur(); if (i !== at) { toy?.press("pad", DIR[i > at ? "right" : "left"]); clickKey("pad"); } show(i, false); });
    list.append(b);
  });
}
function show(i, more) {
  const it = items[at = (i + items.length) % items.length];
  open = more;
  screen.classList.toggle("is-open", more);
  const page = el("div", null, more ? "more" : "cover"), count = el("span", `${at + 1} / ${items.length}`, "count");
  if (more) {
    const dl = el("dl");
    for (const [k, v] of it.facts) dl.append(el("dt", k), el("dd", v));
    page.append(el("h2", it.name), el("small", it.tag), el("p", it.text), dl);
    if (it.url) { const a = extLink(it.url, "go"); a.textContent = W.open + " ↗"; page.append(a); }
  } else {
    const pic = el("div", null, "pic"), head = el("div", null, "head");
    pic.append(it.pic());
    head.append(el("small", it.tag), count);
    page.append(pic, head, el("h2", it.name), el("p", it.hook, "hook"), el("p", it.text, "brief"));
  }
  view.replaceChildren(page);
  view.scrollTop = 0;
  [...list.querySelectorAll("button")].forEach((b, n) => {
    b.setAttribute("aria-current", String(n === at));
    /* 只捲清單自己，不要動到整頁 */
    if (n === at) { list.scrollLeft = b.offsetLeft - (list.clientWidth - b.offsetWidth) / 2; list.scrollTop = b.offsetTop - (list.clientHeight - b.offsetHeight) / 2; }
  });
}

/* ===== 按鍵。看更多時，上下鍵捲動內文，左右鍵換作品 ===== */
const DIR = { left: [-1, 0], right: [1, 0], up: [0, 1], down: [0, -1] };
function press(key) {
  if (box.classList.contains("is-intro")) return finish();
  if (DIR[key]) {
    toy?.press("pad", DIR[key]);
    const step = key === "left" || key === "up" ? -1 : 1;
    if (open && (key === "up" || key === "down")) view.scrollBy({ top: step * 90, behavior: reduceMotion ? "auto" : "smooth" });
    else show(at + step, open);
    clickKey("pad");
  } else if (key === "a") {
    toy?.press("a");
    clickKey("a");
    if (!open) show(at, true);
    else if (items[at].url) window.open(items[at].url, "_blank", "noopener");
  } else if (key === "b") {
    toy?.press("b");
    clickKey("b");
    if (open) show(at, false);
  } else {
    toy?.press("start");
    clickKey("start");
    intro();
  }
}
const KEYS = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down", a: "a", z: "a", Enter: "a", b: "b", x: "b", Escape: "b" };
addEventListener("keydown", (e) => {
  if (box.classList.contains("is-intro")) return finish();
  const key = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key];
  if (!key || e.ctrlKey || e.metaKey || e.altKey || (e.key === "Enter" && e.target.closest("a, button"))) return;
  e.preventDefault();
  press(key);
});
box.querySelectorAll("[data-key]").forEach((b) => b.addEventListener("click", (e) => { if (e.detail) b.blur(); press(b.dataset.key); }));   /* 用滑鼠或手指點的不留焦點，之後按 Enter 才會是 A */
/* 喇叭孔：開關音效 */
const paintSound = () => { const b = $("gb-sound"), text = T.sound[Number(keysOn())]; b.dataset.label = text; b.setAttribute("aria-label", text); b.setAttribute("aria-pressed", String(keysOn())); };
$("gb-sound").addEventListener("click", (e) => { if (e.detail) e.currentTarget.blur(); setSfx(!keysOn()); paintSound(); clickKey("start", 0); });
/* 在螢幕上左右滑也能換 */
let from = null, swiped = false;
view.addEventListener("pointerdown", (e) => { from = [e.clientX, e.clientY]; });
view.addEventListener("pointerup", (e) => {
  if (!from) return;
  const x = e.clientX - from[0], y = e.clientY - from[1];
  from = null;
  if (Math.abs(x) > 40 && Math.abs(x) > Math.abs(y) * 1.5) { swiped = true; press(x < 0 ? "right" : "left"); }
});
/* 點封面等於按 A */
view.addEventListener("click", (e) => { if (!open && !swiped) press("a"); swiped = false; });
view.addEventListener("pointercancel", () => { from = null; });

/* ===== 版面：掌機的大小與每個零件的位置，3D 和 HTML 共用這一份 ===== */
let toy = createHandheld($("gb-canvas"));
const place = (node, r) => Object.assign(node.style, { left: r.x + "px", top: r.y + "px", width: r.w + "px", height: r.h + "px" });
function layout() {
  /* 三種拿法：電腦／平板、手機直拿、手機橫拿（矮而寬） */
  const w = document.documentElement.clientWidth, wide = innerHeight < 520 && w >= 560, phone = w < 700 && !wide, bar = w <= 700 ? 54 : 0;
  const h = Math.max(wide ? 240 : phone ? 440 : 560, innerHeight - box.getBoundingClientRect().top - scrollY - bar);
  Object.assign(box.style, { width: w + "px", height: h + "px", marginLeft: -box.parentElement.getBoundingClientRect().left + "px" });
  let L;
  if (wide) {
    /* 橫拿：按鍵在左右，螢幕在中間 */
    const body = { x: 26, y: 6, w: w - 52, h: h - 12 }, col = Math.min(168, w * 0.2), pw = Math.min(112, col - 34), r = Math.min(52, col * 0.33), mid = h * 0.5;
    const inner = { x: body.x + col, y: body.y + 16, w: body.w - col * 2, h: body.h - 32 }, right = body.x + body.w;
    L = {
      w, h, px: 3, rim: 9, hand: 0.72, body, screen: inner,
      pad: { x: body.x + (col - pw) / 2 - 2, y: mid - pw / 2, w: pw, h: pw },
      a: { x: right - 18 - r, y: mid - r * 0.95, w: r, h: r },
      b: { x: right - 18 - r * 2.2, y: mid - r * 0.35, w: r, h: r },
      start: { x: right - col / 2 - 22, y: body.y + body.h - 26, w: 44, h: 14 },
      sound: { x: body.x + col / 2 - 42, y: body.y + body.h - 62, w: 80, h: 56 },
    };
  } else {
    /* 掌機伸出畫面外，把空間留給螢幕：電腦是下緣，手機直拿時兩側也是 */
    const over = phone ? 16 : 0, body = { y: phone ? 4 : 12, h: h + (phone ? 30 : 60) };
    body.w = Math.round(phone ? Math.min(w, 560) + over * 2 : Math.min(w - (w < 1000 ? 130 : 260), Math.max(h * 0.92, 720)));
    body.x = Math.round((w - body.w) / 2);
    const low = phone ? 178 : Math.min(224, h * 0.345), side = phone ? over + 11 : 30, top = phone ? 14 : 28;
    const inner = { x: body.x + side, y: body.y + top, w: body.w - side * 2, h: h - low - body.y - top };
    const pw = phone ? Math.min(118, w * 0.33) : 132, r = phone ? Math.min(58, w * 0.165) : 66, mid = h - low * 0.5, inset = phone ? over + 14 : 36;
    L = {
      w, h, px: phone ? 3 : 4, rim: phone ? 9 : 20, body, screen: inner,
      pad: { x: body.x + inset, y: mid - pw / 2, w: pw, h: pw },
      a: { x: body.x + body.w - inset - r, y: mid - r * 0.95, w: r, h: r },
      b: { x: body.x + body.w - inset - r * 2.25, y: mid - r * 0.4, w: r, h: r },
      start: { x: phone ? body.x + body.w / 2 - 26 : body.x + body.w - inset - r * 2.25 - 92, y: h - 32, w: 52, h: 14 },
      sound: { x: body.x + body.w / 2 - 40 - (phone ? 0 : body.w * 0.04), y: mid - 34, w: 80, h: 56 },
    };
  }
  const inner = L.screen;
  place(screen, inner); place($("gb-pad"), L.pad); place($("gb-a"), L.a); place($("gb-b"), L.b); place($("gb-body"), L.body);
  place($("gb-start"), { x: L.start.x - 14, y: L.start.y - 15, w: 80, h: 44 });
  const cols = inner.w >= 500 && inner.h < inner.w * 1.1 && !wide;   /* 清單放左邊；不然放上面一排 */
  screen.classList.toggle("is-wide", cols);
  screen.classList.toggle("is-side", wide);
  screen.classList.toggle("is-low", inner.h < 330);
  screen.classList.toggle("is-tall", !cols && inner.h > 430);   /* 直拿有空位，封面多放一段簡介 */
  box.classList.toggle("is-tiny", w < 350);
  place($("gb-sound"), L.sound);
  toy?.layout(L);
}

/* ===== 開場動畫：按任何鍵或點一下就跳過 ===== */
let timer = 0;
function finish() {
  clearTimeout(timer);
  toy?.finish();
  box.classList.remove("is-intro");
  show(at, open);
}
function intro() {
  if (!toy || reduceMotion) return;
  open = false;
  box.classList.add("is-intro");
  toy.play(() => { if (box.classList.contains("is-intro")) finish(); });
  timer = setTimeout(finish, 5000);   /* 分頁在背景時動畫會停住，時間到就直接顯示 */
}
$("gb-skip").addEventListener("click", finish);
$("gb-canvas").addEventListener("pointerdown", () => { if (box.classList.contains("is-intro")) finish(); });

function words() {
  load();
  const label = { left: W.prev, right: W.next, up: W.up, down: W.down };
  for (const k in label) box.querySelector(`[data-key="${k}"]`).setAttribute("aria-label", label[k]);
  $("gb-a").dataset.label = W.more; $("gb-a").setAttribute("aria-label", "A · " + W.more);
  $("gb-b").dataset.label = W.back; $("gb-b").setAttribute("aria-label", "B · " + W.back);
  $("gb-start").dataset.label = W.replay; $("gb-start").setAttribute("aria-label", W.replay);
  $("gb-skip").textContent = W.skip;
  paintSound();
  drawList();
  show(at, open);
}
const lost = () => { toy = null; box.classList.add("is-flat"); };
if (toy) toy.onLost = lost; else lost();
box.toy = toy;
layout();
words();
addEventListener("site:lang", () => { layout(); words(); });
let wait = 0;
addEventListener("resize", () => { clearTimeout(wait); wait = setTimeout(() => { layout(); show(at, open); }, 80); });
intro();
})();
