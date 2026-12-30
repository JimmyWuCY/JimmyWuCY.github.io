/* 經歷頁的闖關版：捲動頁面，角色往前走。沒有動畫程式或訪客要求減少動態時整段不顯示，文字版都在上面。 */
/* 各關的場景道具（由舊到新）：工廠煙囪、機房機櫃、電信塔、球鞋 */
const PROPS = [
  { rows: ["....ss....", "...s..s...", "....ss....", ".....s....", "...bbbb...", "...brrb...", "...bbbb...", "...bbbb...", "...bbbb...", "..bbbbbb..", "..bbbbbb..", ".bbbbbbbb."],
    colors: { s: "#b39f95", b: "#4a2f3a", r: "#e2733d" } },
  { rows: [".bbbbbbbb.", ".bkkkkkkb.", ".bktkkgkb.", ".bkkkkkkb.", ".bbbbbbbb.", ".bkkkkkkb.", ".bkgkktkb.", ".bkkkkkkb.", ".bbbbbbbb.", ".bkkkkkkb.", ".bktkgkkb.", ".bbbbbbbb."],
    colors: { b: "#b39f95", k: "#140d18", t: "#62b8a5", g: "#f2c14e" } },
  { rows: ["....rr....", "....ii....", "...iiii...", "....ii....", "..i.ii.i..", "...iiii...", "....ii....", "...i..i...", "...iiii...", "..i....i..", "..iiiiii..", ".i......i."],
    colors: { i: "#b39f95", r: "#e2733d" } },
  { rows: ["......ww....", ".....wwww...", "....wwtww...", "..wwwwtwww..", ".rrrrwtwwww.", "rrrrrrrrrrrr", "kkkkkkkkkkkk"],
    colors: { w: "#f3e4c8", t: "#62b8a5", r: "#e2733d", k: "#140d18" } },
];
function makeProp({ rows, colors }) {
  const c = el("canvas", null, "prop");
  c.width = rows[0].length;
  c.height = rows.length;
  const ctx = c.getContext("2d");
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (colors[ch]) { ctx.fillStyle = colors[ch]; ctx.fillRect(x, y, 1, 1); }
  }));
  c.style.width = `calc(${c.width} * var(--pp))`;
  c.style.height = `calc(${c.height} * var(--pp))`;
  return c;
}

/* 存檔：記住訪客上次走到第幾關 */
let best = -1;
try { best = Number(localStorage.getItem("best") ?? -1); } catch {}
if (!Number.isInteger(best)) best = -1;

/* ===== 關卡說明卡 ===== */
let stage = -1;            // -1 開場說明、0..n-1 各關卡（由舊到新）
let got = 0;               // 已經走到、掉出戰利品的關卡數
let heroFrame = 0;
$("card-loot").addEventListener("click", () => { if (stage >= 0) openItem(items[stage]); });
function fillCard(animate) {
  const lead = stage < 0;
  const s = lead ? null : stages[stage];
  const title = lead ? T.stageIntro.title : s.org;
  $("card-when").textContent = lead ? T.stageIntro.top : s.when;
  $("card-lv").textContent = lead ? "" : (stage === stages.length - 1 ? T.current : "LV " + (stage + 1));
  $("card-sum").textContent = lead ? T.stageIntro.sum : s.sum;
  $("card-loot").hidden = lead;
  $("card-loot").textContent = lead ? "" : s.loot.name;
  const org = $("card-org");
  const role = lead ? null : el("span", " · " + s.role);
  const finish = () => { org.textContent = title; if (role) org.append(role); };
  if (hasGsap) gsap.killTweensOf(org);
  if (animate && window.ScrambleTextPlugin) {
    org.textContent = "";
    gsap.to(org, { duration: 0.5, scrambleText: { text: title, chars: "▓▒░#/", speed: 0.6 }, onComplete: finish });
    gsap.fromTo("#card", { y: 12 }, { y: 0, duration: 0.24, ease: "steps(3)" });
  } else {
    finish();
  }
  $("hud-stage").textContent = lead ? 0 : stage + 1;
  $("hud-total").textContent = stages.length;
  $("hud-items-total").textContent = stages.length;
  /* 戰利品：走到過的關卡都算拿到，往回走也不會消失 */
  document.querySelectorAll(".gem").forEach((g, i) => {
    if (i > stage || g.dataset.got) return;
    g.dataset.got = "1";
    got++;
    if (animate) SOUND.item();
    if (hasGsap) gsap.fromTo(g, { scale: 0, y: 40, rotation: 45 }, { scale: 1, y: 0, rotation: 45, duration: 0.45, ease: "back.out(3)" });
  });
  $("hud-items").textContent = got;
  $("hud-year").textContent = lead ? "----" : s.when.slice(0, 4);
  document.querySelectorAll(".spot").forEach((n, i) => n.classList.toggle("on", i === stage));
}

/* ===== 關卡：捲動 = 往前走（GSAP ScrollTrigger 釘住畫面並把捲動量轉成進度） ===== */
function startLevel() {
  const game = $("game"), world = $("world");
  const HEIGHTS = ["34%", "44%", "54%", "66%"];
  const spots = stages.map((s, i) => {
    const last = i === stages.length - 1;
    const spot = el("div", null, "spot" + (last ? " goal" : ""));
    if (last) spot.append(el("div", null, "flag"));
    const sign = el("div", null, "sign");
    sign.append("LV" + (i + 1), el("br"), s.when.slice(0, 4));
    const bld = el("div", null, "bld");
    bld.style.height = HEIGHTS[i] || "50%";
    bld.append(el("div", null, "gem"));
    spot.append(sign, bld);
    if (PROPS[i]) spot.append(makeProp(PROPS[i]));
    world.append(spot);
    return spot;
  });
  /* 下一關：還沒解鎖，只露出一角 */
  const mystery = el("div", null, "spot mystery");
  const msign = el("div", null, "sign");
  msign.append("LV" + (stages.length + 1), el("br"), "????");
  const mbld = el("div", null, "bld");
  mbld.style.height = "72%";
  mystery.append(msign, mbld);
  world.append(mystery);
  /* 金幣：每關的數字成果，排在該關與下一關之間 */
  const coins = stages.flatMap((s, i) => (s.coins || []).map((_, k) => {
    const node = el("div", null, "coin");
    world.append(node);
    return { node, stage: i, k, of: s.coins.length, x: 0 };
  }));
  const skies = [...game.querySelectorAll(".sky")];
  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  let coinOn = -1, wasClear = false;
  /* 終點旁站著任務櫃檯的 NPC，呼應頁面最後的 Quest board */
  const npc = el("canvas", null, "npc");
  npc.width = npc.height = 24;
  drawNpc(npc);
  world.append(npc);

  let heroX = 0, spacing = 0, travel = 1, xs = [];
  function layout() {
    const gw = game.clientWidth;
    heroX = gw * 0.25;
    spacing = Math.max(360, gw * 0.7);
    xs = spots.map((_, i) => heroX + spacing * 0.8 + i * spacing);
    spots.forEach((n, i) => { n.style.left = xs[i] + "px"; });
    travel = xs[xs.length - 1] - heroX;
    npc.style.left = xs[xs.length - 1] + spots[0].offsetWidth * 0.5 + npc.offsetWidth * 0.75 + "px";
    mystery.style.left = xs[xs.length - 1] + spacing * 0.62 + "px";
    for (const c of coins) {
      /* 排在離開該關後的前半段，下一關的說明卡出現前（0.7）就收完，數字才不會被算到別家公司 */
      c.x = xs[c.stage] + spacing * (0.2 + 0.22 * c.k);
      c.node.style.left = c.x + "px";
    }
  }

  const state = { p: 0 };
  function draw() {
    const dist = state.p * travel;
    world.style.transform = `translate3d(${-dist}px,0,0)`;
    $("ground").style.backgroundPositionX = `${-dist}px`;
    $("far").style.backgroundPositionX = `${-dist * 0.35}px`;
    $("stars").style.backgroundPositionX = `${-dist * 0.1}px, ${-dist * 0.06}px`;
    $("hud-bar").style.width = state.p * 100 + "%";
    const f = Math.floor(dist / 22) % 2;
    if (f !== heroFrame) {
      heroFrame = f;
      drawHero($("hero"), f);
      $("hero").style.transform = f ? "translateY(-4px)" : "";
      if (f) SOUND.step();
    }
    let active = -1;
    xs.forEach((x, i) => { if (dist >= x - heroX - spacing * 0.3) active = i; });
    if (active !== stage) {
      stage = active;
      fillCard(true);
      if (stage > best) { best = stage; try { localStorage.setItem("best", String(best)); } catch {} }
    }
    const clear = state.p >= 0.985;
    $("clear").hidden = !clear;
    if (clear && !wasClear) SOUND.clear();
    wasClear = clear;

    /* 日夜：清晨出發，走到現在是夜晚 */
    const p = state.p;
    skies.forEach((n, k) => { if (k) n.style.opacity = clamp01(p * 3 - (k - 1)); });
    $("stars").style.opacity = 0.7 * clamp01(p * 3 - 1.4);
    $("moon").style.opacity = clamp01(p * 3 - 2);
    const t = clamp01(p / 0.72);
    $("sun").style.left = 12 + t * 76 + "%";
    $("sun").style.top = 60 - Math.sin(Math.PI * t) * 48 + "%";

    /* 金幣：角色走過就收下，並在畫面上方顯示那個數字成果 */
    const hx = dist + heroX;
    let on = -1;
    coins.forEach((c, i) => {
      const passed = hx >= c.x;
      c.node.classList.toggle("got", passed);
      if (passed && hx < c.x + spacing * 0.2) on = i;
    });
    if (on !== coinOn) {
      const gained = on > coinOn;
      coinOn = on;
      $("toast").hidden = on < 0;
      if (on >= 0) {
        $("toast-text").textContent = "● " + stages[coins[on].stage].coins[coins[on].k];
        gsap.fromTo("#toast-text", { y: 10 }, { y: 0, duration: 0.2, ease: "steps(3)" });
        if (gained) SOUND.coin();
      }
    }
  }

  layout();
  draw();
  gsap.to(state, {
    p: 1,
    ease: "none",
    onUpdate: draw,
    scrollTrigger: {
      trigger: "#pin",
      pin: true,
      start: "top top",
      end: () => "+=" + Math.round(travel * 0.77),
      scrub: 0.4,
      invalidateOnRefresh: true,
      onRefreshInit: layout,
      onRefresh: draw,
    },
  });
}


if (hasGsap && window.ScrollTrigger && !reduceMotion) {
  gsap.registerPlugin(ScrollTrigger, ...[window.ScrambleTextPlugin].filter(Boolean));
  $("play").hidden = false;
  drawHero($("hero"), 0);
  onRender(() => {
    fillCard(false);
    $("play-back").textContent = best < 0 ? T.stageIntro.sum : best >= stages.length - 1 ? T.backAll : T.back.replace("{n}", best + 1);
    ScrollTrigger.refresh();
  });
  startLevel();
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
}
