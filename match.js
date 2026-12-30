/* 聯絡頁：聯絡方式與公會櫃檯的需求比對。
   訪客貼文字或丟檔案 → 後端逐項比對 → 畫出適配卡和依據。
   訪客和 AI 的文字一律用 textContent 顯示；卡片上只放我們自己的文字，不放訪客寫的內容。 */
const LIMIT = { text: 4000, file: 1024 * 1024 };
let picked = null;      // 選好的 PDF 或圖片：{ type, data, name }
let result = null;      // 最近一次的比對結果
let busy = false, status = "intro";

const tier = (score) => (score >= 85 ? "S" : score >= 70 ? "A" : score >= 45 ? "B" : "C");

onRender(() => {
  $("menu").replaceChildren(...T.links.map((link) => {
    const a = extLink(link.href);
    a.append(el("span", link.label, "to"), el("small", link.tag), el("span", link.say, "about"));
    return listItem(a);
  }));
  $("speaker").textContent = T.npc;
  const M = T.match;
  $("match").hidden = !MATCH_URL;
  $("match-text").placeholder = M.placeholder;
  $("match-text").setAttribute("aria-label", M.label);
  $("match-pick").textContent = M.pick;
  $("match-kinds").textContent = M.kinds;
  $("match-go").textContent = M.go;
  $("match-note").textContent = M.note;
  $("match-drop-file").textContent = M.remove;
  $("match-how").replaceChildren(el("summary", M.how), ...M.howLines.map((t) => el("p", t)));
  showCount();
  talk(status);
  if (result) showResult();
});

/* 方向鍵只在焦點位於選單內時接管，其他時候留給頁面捲動 */
$("menu").addEventListener("keydown", (e) => {
  if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
  e.preventDefault();
  const list = [...$("menu").querySelectorAll("a")], i = list.indexOf(document.activeElement);
  list[(i + (e.key === "ArrowDown" ? 1 : list.length - 1)) % list.length].focus();
});

/* 櫃檯說的話：記住代碼，切換語言時才能跟著換 */
function talk(code) {
  status = code;
  say(code === "done" ? T.match.tiers[tier(result.score ?? 0)][1] : T.match.say[code] || T.match.say.upstream);
}
function showCount() {
  const n = [...$("match-text").value].length;
  $("match-count").textContent = n ? `${n} / ${LIMIT.text}` : "";
  $("match-count").classList.toggle("over", n > LIMIT.text);
}
function setFile(file) {
  picked = file;
  $("match-file").hidden = !file;
  $("match-name").textContent = file ? file.name : "";
  $("match-text").disabled = !!file;
}

/* ===== 讀檔案：能在瀏覽器裡轉成文字的就先轉，讓訪客看到會送出什麼 ===== */
const base64 = (blob) => new Promise((ok, no) => {
  const r = new FileReader();
  r.onload = () => ok(String(r.result).split(",")[1] || "");
  r.onerror = no;
  r.readAsDataURL(blob);
});
function decode(bytes) {
  try { return new TextDecoder("utf-8", { fatal: true }).decode(bytes); }
  catch { return new TextDecoder("big5").decode(bytes); }   /* 舊的 Windows 記事本檔案 */
}
/* docx 是 zip：從目錄找到 word/document.xml，解壓後取出文字。解壓超過 4 MB 就放棄，避免壓縮炸彈 */
async function docxText(buffer) {
  const v = new DataView(buffer), bytes = new Uint8Array(buffer);
  let end = bytes.length - 22;
  while (end >= 0 && v.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw Error("zip");
  let at = v.getUint32(end + 16, true);
  for (let i = v.getUint16(end + 10, true); i > 0; i--) {
    const nameLen = v.getUint16(at + 28, true);
    const name = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + nameLen));
    if (name === "word/document.xml") {
      const method = v.getUint16(at + 10, true), size = v.getUint32(at + 20, true), head = v.getUint32(at + 42, true);
      const from = head + 30 + v.getUint16(head + 26, true) + v.getUint16(head + 28, true);
      let stream = new Blob([bytes.subarray(from, from + size)]).stream();
      if (method === 8) stream = stream.pipeThrough(new DecompressionStream("deflate-raw"));
      const reader = stream.getReader(), parts = [];
      for (let total = 0; ;) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.length;
        if (total > 4 * 1024 * 1024) { reader.cancel(); throw Error("big"); }
        parts.push(value);
      }
      const xml = new DOMParser().parseFromString(await new Blob(parts).text(), "application/xml");
      const NS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
      return [...xml.getElementsByTagNameNS(NS, "p")].map((p) => [...p.getElementsByTagNameNS(NS, "t")].map((t) => t.textContent).join("")).filter(Boolean).join("\n");
    }
    at += 46 + nameLen + v.getUint16(at + 30, true) + v.getUint16(at + 32, true);
  }
  throw Error("docx");
}
/* 圖片重畫成 JPEG：縮小檔案，也順便去掉照片裡的拍攝地點等資訊 */
async function photo(file) {
  const img = await createImageBitmap(file);
  const k = Math.min(1, 1800 / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(img.width * k));
  c.height = Math.max(1, Math.round(img.height * k));
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(img, 0, 0, c.width, c.height);
  return new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.85));
}
async function take(file) {
  if (!file || busy) return;
  const ext = file.name.split(".").pop().toLowerCase();
  try {
    if (file.size > 12 * 1024 * 1024) return talk("too_large");
    if (["txt", "md", "docx"].includes(ext)) {
      const buffer = await file.arrayBuffer();
      const text = (ext === "docx" ? await docxText(buffer) : decode(buffer)).trim();
      if (!text) return talk("unreadable");
      const chars = [...text];
      setFile(null);
      $("match-text").value = chars.slice(0, LIMIT.text).join("");
      showCount();
      return talk(chars.length > LIMIT.text ? "cut" : "loaded");
    }
    const isPdf = ext === "pdf", isImage = ["png", "jpg", "jpeg", "webp"].includes(ext);
    if (!isPdf && !isImage) return talk("kind");
    const blob = isPdf ? file : await photo(file);
    if (blob.size > LIMIT.file) return talk("too_large");
    setFile({ type: isPdf ? "application/pdf" : "image/jpeg", data: await base64(blob), name: file.name });
    talk("ready");
  } catch { talk("unreadable"); }
}
$("match-input").addEventListener("change", (e) => { take(e.target.files[0]); e.target.value = ""; });
$("match-pick").addEventListener("click", () => $("match-input").click());
$("match-drop-file").addEventListener("click", () => { setFile(null); talk("intro"); $("match-text").focus(); });
$("match-text").addEventListener("input", showCount);
$("match-text").addEventListener("paste", (e) => {
  const file = [...(e.clipboardData?.files || [])][0];
  if (file) { e.preventDefault(); take(file); }
});
/* 檔案丟在頁面任何地方都收，免得瀏覽器直接把檔案打開、離開這一頁 */
const hasFile = (e) => [...(e.dataTransfer?.types || [])].includes("Files");
let hover = 0;
const glow = (on) => $("match-form").classList.toggle("is-over", on);
addEventListener("dragenter", (e) => { if (hasFile(e)) { hover++; glow(true); } });
addEventListener("dragleave", (e) => { if (hasFile(e) && --hover <= 0) { hover = 0; glow(false); } });
addEventListener("dragover", (e) => { if (hasFile(e)) e.preventDefault(); });
addEventListener("drop", (e) => {
  if (!hasFile(e)) return;
  e.preventDefault();
  hover = 0;
  glow(false);
  take(e.dataTransfer.files[0]);
});

/* ===== 送出比對 ===== */
$("match-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (busy || !MATCH_URL) return;
  const text = $("match-text").value.trim(), n = [...text].length;
  if (!picked && n < 4) return talk("empty_input");
  if (!picked && n > LIMIT.text) return talk("too_long");
  busy = true;
  $("match").classList.add("is-busy");
  $("match-go").disabled = true;
  $("match-result").hidden = true;
  result = null;
  talk("reading");
  const later = setTimeout(() => talk("judging"), 3500);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 45000);
  let code = "upstream";
  try {
    const res = await fetch(MATCH_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(picked ? { file: { type: picked.type, data: picked.data } } : { text }),
      signal: ctrl.signal,
    });
    const data = await res.json().catch(() => null);
    if (res.ok && Array.isArray(data?.rows)) { result = data; code = data.score == null ? "no_score" : "done"; }
    else if (typeof data?.error === "string" && Object.hasOwn(T.match.say, data.error)) code = data.error;
  } catch {}
  clearTimeout(timer);
  clearTimeout(later);
  busy = false;
  $("match").classList.remove("is-busy");
  $("match-go").disabled = false;
  talk(code);
  if (!result) return;
  await showResult();
  $("match-result").scrollIntoView({ block: "start", behavior: reduceMotion ? "auto" : "smooth" });
});

/* ===== 結果：左邊卡片，右邊逐項依據 ===== */
const tally = (rows) => Object.fromEntries(["met", "partial", "none", "unclear"].map((v) => [v, rows.filter((r) => r.verdict === v).length]));
async function showResult() {
  const M = T.match, lang = T === SITE.zh ? "zh" : "en";
  const order = ["met", "partial", "none", "unclear"];
  const rows = [...result.rows].sort((a, b) => order.indexOf(a.verdict) - order.indexOf(b.verdict));
  $("match-rows").replaceChildren(...rows.map((r) => {
    const li = el("li", null, "v-" + r.verdict);
    const top = el("div", null, "row-top");
    top.append(el("b", M.verdicts[r.verdict]), el("span", r[lang], "row-name"));
    if (r.need === "nice") top.append(el("small", M.nice));
    li.append(top);
    for (const ev of r.evidence) {
      const p = el("p");
      p.append(el("strong", ev[lang][0]), document.createTextNode(" " + ev[lang][1]));
      li.append(p);
    }
    return li;
  }));
  $("match-few").hidden = result.score == null || result.rows.filter((r) => r.verdict !== "unclear").length >= 3;
  $("match-few").textContent = M.few;
  $("match-list-title").textContent = M.listTitle;
  $("match-save").textContent = M.save;
  $("match-mail").textContent = M.mail;
  $("match-mail").href = "mailto:" + EMAIL;
  $("match-card").hidden = result.score == null;
  $("match-result").hidden = false;
  if (result.score != null) await drawCard($("match-canvas"), result, lang);
}
$("match-save").addEventListener("click", () => $("match-canvas").toBlob((blob) => {
  const a = el("a");
  a.href = URL.createObjectURL(blob);
  a.download = "jimmy-wu-match.png";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}));

/* ===== 適配卡 1080×1440 ===== */
const ICONS = {
  S: ["....y..y....", ".y..yyyy..y.", ".yy.yyyy.yy.", ".yyyyyyyyyy.", ".yyryyyyryy.", ".yyyyyyyyyy.", ".oooooooooo.", ".yyyyyyyyyy."],
  A: ["..........ww", ".........www", "........www.", ".......www..", "......www...", ".o...www....", ".oo.www.....", "..oowo......", "...ooo......", "..rr.oo.....", ".rr.........", ".r.........."],
  B: ["...yyyyyy...", "..yyyyyyyy..", "..yy....yy..", "........yy..", ".......yyy..", "......yyy...", ".....yyy....", ".....yy.....", "............", ".....yy.....", ".....yy....."],
  C: ["...w..w.....", "....w..w....", "...w..w.....", "............", ".tttttttt...", ".tttttttttt.", ".tttttttt.t.", ".tttttttt.t.", ".ttttttttt..", "..tttttt....", ".oooooooo..."],
};
const ICON_COLORS = { y: "#f2c14e", o: "#a5683b", r: "#e2733d", w: "#f3e4c8", t: "#62b8a5" };
const WALL = { S: ["#5a3f4c", "#4a3340"], A: ["#3f5a5c", "#344b4e"], B: ["#4a4166", "#3d3555"], C: ["#4b4550", "#3e3943"] };
function sprite(ctx, rows, colors, x, y, k) {
  rows.forEach((row, j) => [...row].forEach((ch, i) => {
    if (colors[ch]) { ctx.fillStyle = colors[ch]; ctx.fillRect(x + i * k, y + j * k, k, k); }
  }));
}
/* 字太寬就縮小，還放不下就截斷 */
function fit(ctx, text, x, y, max, size, font, min = 30) {
  let s = size;
  do { ctx.font = `${s}px ${font}`; } while (ctx.measureText(text).width > max && (s -= 2) >= min);
  let t = text;
  while (ctx.measureText(t).width > max && t.length > 1) t = t.slice(0, -2).trimEnd() + "…";
  ctx.fillText(t, x, y);
}
/* 基本條件，不算經驗，不列在卡片的「相關經驗」 */
const PLAIN = new Set(["years", "current", "open_to_work", "remote", "english", "degree"]);
let drawing = 0;
async function drawCard(canvas, { score, rows }, lang) {
  const turn = ++drawing, M = T.match, t = tier(score);
  const PX = '"Press Start 2P", "Cubic 11", monospace';
  const BODYF = lang === "zh" ? '"Cubic 11", "Microsoft JhengHei", sans-serif' : '"IBM Plex Mono", monospace';
  const tops = [...new Map(rows.filter((r) => r.verdict === "met").concat(rows.filter((r) => r.verdict === "partial")).flatMap((r) => r.evidence).filter((e) => !PLAIN.has(e.id)).map((e) => [e.id, e])).values()].slice(0, 3).map((e) => e[lang][0]);
  const n = tally(rows);
  const words = [M.tiers[t].join(""), M.cardTop, M.cardWhy, M.cardNote, M.counts(n), ...tops].join("");
  /* 網路慢時最多等字體 4 秒，寧可先用系統字畫出來 */
  await Promise.race([new Promise((ok) => setTimeout(ok, 4000)), Promise.allSettled([document.fonts.load('40px "Press Start 2P"', "A1%"), document.fonts.load('44px "Cubic 11"', words), document.fonts.load('40px "IBM Plex Mono"', "A1")])]);
  if (turn !== drawing) return;   /* 等字體時又切了語言：讓後面那次畫 */
  const ctx = canvas.getContext("2d"), W = 1080, H = 1440, k = 12;
  ctx.imageSmoothingEnabled = false;
  ctx.textBaseline = "alphabetic";
  const box = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };

  /* 公會大廳 */
  box(0, 0, W, H, "#241a29");
  const [w1, w2] = WALL[t];
  box(0, 0, W, 600, w1);
  for (let y = 0, r = 0; y < 456; y += 48, r++) for (let x = r % 2 ? -60 : 0; x < W; x += 120) { box(x, y + 42, 120, 6, w2); box(x + 114, y, 6, 48, w2); }
  box(0, 456, W, 12, "#140d18");
  for (let x = 0; x < W; x += 120) box(x, 468, 114, 132, "#6b4630");
  if (t === "S") for (let i = 0; i < 26; i++) box((i * 397) % 1040 + 12, (i * 173) % 430 + 12, 12, 12, ["#f2c14e", "#e2733d", "#62b8a5", "#f3e4c8"][i % 4]);
  for (const x of [24, 520]) {   /* 掛旗 */
    box(x, 0, 120, 204, "#e2733d"); box(x + 12, 0, 96, 192, "#b5522a");
    box(x + 36, 60, 48, 48, "#f2c14e"); box(x + 48, 72, 24, 24, "#b5522a");
    box(x, 204, 36, 24, "#e2733d"); box(x + 84, 204, 36, 24, "#e2733d");
  }
  sprite(ctx, patch(NPC, costume?.npcRows), { ...NPC_COLORS, ...costume?.npcColors }, 156, 264, k);
  box(96, 456, 408, 24, "#c98a55"); box(108, 480, 384, 108, "#8a5a38"); box(132, 504, 144, 60, "#6b4630"); box(324, 504, 144, 60, "#6b4630");
  box(384, 432, 84, 24, "#f3e4c8"); box(408, 438, 36, 6, "#a5683b");
  const hop = t === "S" ? 36 : 0;
  box(672, 564, 252, 12, "rgba(20,13,24,.45)");
  sprite(ctx, [...LOOK.body, ...LEGS[0]], LOOK.colors, 648, 282 - hop, k);
  /* 頭上的對話泡泡 */
  box(690, 48 - hop / 3, 216, 180, "#140d18"); box(678, 60 - hop / 3, 240, 156, "#140d18");
  box(702, 60 - hop / 3, 192, 156, "#35273b"); box(690, 72 - hop / 3, 216, 132, "#35273b"); box(786, 228 - hop / 3, 24, 12, "#140d18");
  const ic = ICONS[t];
  sprite(ctx, ic, ICON_COLORS, 726, Math.round(138 - hop / 3 - ic.length * 6), 12);

  /* 分數 */
  box(0, 600, W, 12, "#140d18");
  ctx.textAlign = "left";
  ctx.fillStyle = "#7cc9b7"; fit(ctx, M.cardTop, 60, 690, 640, 40, BODYF);
  ctx.fillStyle = "#f2c14e"; ctx.font = `136px ${PX}`; ctx.fillText(score + "%", 52, 862);
  ctx.fillStyle = "#f3e4c8"; fit(ctx, M.tiers[t][0], 60, 936, 960, 55, BODYF);
  /* 等級章 */
  box(844, 648, 176, 176, "#e2733d"); box(856, 660, 152, 152, "#241a29");
  ctx.textAlign = "center"; ctx.fillStyle = "#e2733d"; ctx.font = `88px ${PX}`; ctx.fillText(t, 936, 784);
  /* 刻度條 */
  box(60, 964, 960, 36, "#140d18"); box(66, 970, 948, 24, "#35273b");
  for (let i = 0; i < 20; i++) if (score >= (i + 1) * 5 - 2.5) box(69 + i * 47.4, 973, 41, 18, "#62b8a5");
  ctx.textAlign = "left";
  ctx.fillStyle = "#c2b0a5"; fit(ctx, M.counts(n), 60, 1050, 960, 36, BODYF);
  /* 只列放得下的筆數，不把名稱截斷 */
  const sep = lang === "zh" ? "、" : ", ";
  ctx.font = `34px ${BODYF}`;
  while (tops.length > 1 && ctx.measureText(M.cardWhy + tops.join(sep)).width > 960) tops.pop();
  if (tops.length) { ctx.fillStyle = "#f3e4c8"; fit(ctx, M.cardWhy + tops.join(sep), 60, 1108, 960, 38, BODYF); }
  /* 聯絡方式 */
  box(60, 1140, 960, 4, "#5a4a60");
  ctx.fillStyle = "#f2c14e"; ctx.font = `36px ${PX}`; ctx.fillText(NAME, 60, 1204);
  ctx.fillStyle = "#f3e4c8";
  const MONO = '"IBM Plex Mono", monospace', plain = (u) => u.replace(/^https:\/\/(www\.)?/, "").replace(/\/$/, "");
  fit(ctx, EMAIL, 60, 1266, 960, 40, MONO);
  fit(ctx, plain(LINKEDIN), 60, 1324, 960, 40, MONO);
  fit(ctx, plain(GITHUB), 60, 1382, 960, 40, MONO);
  ctx.fillStyle = "#c2b0a5"; ctx.textAlign = "right"; fit(ctx, M.cardNote, 1020, 1204, 520, 28, BODYF, 20);
  canvas.setAttribute("aria-label", M.alt(score, M.tiers[t][0]) + " " + M.counts(n));
}
/* 從首頁的連結過來時直接捲到櫃檯（區塊由程式打開，瀏覽器自己捲不到） */
if (location.hash === "#match") $("match").scrollIntoView();
