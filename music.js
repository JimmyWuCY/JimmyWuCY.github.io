/* 全站音樂：導覽列的開關、首頁的唱機和薩克斯風都用這一套。
   曲子是自己寫的，用 Web Audio 即時合成，沒有音檔。預設關閉，訪客按了才會響。
   換頁時記下開始的時間，下一頁從同一個位置接著播；分頁切到背景時暫停。 */
const Music = (() => {
  /* 和弦：[根音 MIDI, 性質]，一小節一個；lead 每個音是 [第幾拍, MIDI 音高, 幾拍長]。
     swing 是後半拍落在哪裡：0.5 是平均，0.67 是搖擺 */
  const RECORDS = [
    { id: "morning", bpm: 104, swing: 0.5, voice: "keys", bass: "bossa",
      chords: [[41, "maj7"], [38, "m7"], [43, "m7"], [36, "7"], [45, "m7"], [38, "7"], [43, "m7"], [36, "7"]],
      lead: [[0, 69, 0.9], [1, 72, 0.5], [1.5, 76, 1.4], [3.5, 74, 0.5], [4, 77, 1.4], [5.5, 76, 0.5], [6, 72, 1.5], [8, 74, 0.9], [9, 70, 0.5], [9.5, 77, 1.8], [12, 76, 0.9], [13, 74, 0.5], [13.5, 72, 1.8],
        [16, 76, 0.9], [17, 79, 0.5], [17.5, 76, 1.4], [19.5, 74, 0.5], [20, 78, 1.4], [21.5, 76, 0.5], [22, 74, 1.5], [24, 77, 0.9], [25, 74, 0.5], [25.5, 70, 1.4], [28, 72, 0.5], [28.5, 74, 0.5], [29, 76, 0.9], [30, 79, 1.5]] },
    { id: "noon", bpm: 126, swing: 0.67, voice: "keys", bass: "walk",
      walk: [50, 53, 57, 60, 43, 47, 50, 53, 48, 52, 55, 57, 45, 49, 52, 55, 50, 53, 57, 56, 55, 53, 50, 47, 48, 52, 55, 52, 48, 43, 45, 49],
      chords: [[38, "m7"], [43, "7"], [36, "maj7"], [45, "7"], [38, "m7"], [43, "7"], [36, "maj7"], [36, "maj7"]],
      lead: [[0.67, 69, 0.3], [1, 72, 0.6], [1.67, 74, 0.3], [2, 77, 1.4], [4, 76, 0.6], [4.67, 74, 0.3], [5, 71, 0.9], [6.67, 67, 0.3], [7, 71, 0.8], [8, 72, 1.5], [10.67, 76, 0.3], [11, 79, 0.8], [12, 76, 0.6], [12.67, 73, 0.3], [13, 69, 1.4],
        [16.67, 77, 0.3], [17, 76, 0.6], [17.67, 74, 0.3], [18, 72, 1.2], [20, 74, 0.6], [20.67, 71, 0.3], [21, 67, 1.2], [23.67, 71, 0.3], [24, 72, 0.6], [24.67, 76, 0.3], [25, 72, 2.2]] },
    { id: "night", bpm: 70, swing: 0.67, voice: "sax", bass: "slow",
      chords: [[38, "m7"], [46, "maj7"], [43, "m7"], [45, "7"], [41, "maj7"], [46, "maj7"], [40, "m7b5"], [45, "7"]],
      lead: [[0, 69, 2.4], [2.67, 72, 0.3], [3, 74, 0.9], [4, 77, 1.6], [5.67, 76, 0.3], [6, 74, 1.6], [8, 70, 1.5], [9.67, 74, 0.3], [10, 77, 1.7], [12, 76, 1.5], [13.67, 73, 0.3], [14, 69, 1.6],
        [16, 72, 2.4], [18.67, 76, 0.3], [19, 77, 0.9], [20, 74, 2.6], [24, 70, 0.9], [25, 74, 0.9], [26, 79, 1.6], [28, 76, 0.9], [29, 73, 0.9], [30, 69, 1.8]] },
  ];
  const TONES = { maj7: [4, 7, 11, 14], m7: [3, 7, 10, 14], 7: [4, 10, 14, 19], m7b5: [3, 6, 10, 12] };          // 鋼琴按的音
  const SCALE = { maj7: [0, 2, 4, 7, 9, 11], m7: [0, 2, 3, 5, 7, 10], 7: [0, 2, 4, 7, 9, 10], m7b5: [0, 3, 5, 6, 10] };   // 即興用的音
  const LOOP = 32;                       // 八小節
  const hz = (m) => 440 * 2 ** ((m - 69) / 12);

  /* ===== 樂器。ctx 可以是即時的，也可以是離線算圖用的 ===== */
  function band(ctx) {
    const master = ctx.createGain(), squeeze = ctx.createDynamicsCompressor(), room = ctx.createConvolver(), wet = ctx.createGain(), dry = ctx.createGain();
    master.gain.value = 0;
    squeeze.threshold.value = -16; squeeze.ratio.value = 4;
    /* 房間殘響：一段漸弱的雜訊 */
    const rate = ctx.sampleRate, echo = ctx.createBuffer(2, rate * 1.3, rate), hiss = ctx.createBuffer(1, rate, rate), dust = ctx.createBuffer(1, rate * 4, rate);
    for (let c = 0; c < 2; c++) { const d = echo.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3; }
    { const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    /* 黑膠的細碎雜音 */
    { const d = dust.getChannelData(0); for (let n = 0; n < 34; n++) { const at = Math.floor(Math.random() * (d.length - 60)), v = 0.15 + Math.random() * 0.5; for (let i = 0; i < 40; i++) d[at + i] = v * (Math.random() * 2 - 1) * (1 - i / 40); } }
    room.buffer = echo; wet.gain.value = 0.22;
    dry.connect(squeeze); dry.connect(room); room.connect(wet).connect(squeeze); squeeze.connect(master).connect(ctx.destination);
    const crackle = ctx.createBufferSource(), low = ctx.createGain();
    crackle.buffer = dust; crackle.loop = true; low.gain.value = 0.05;
    crackle.connect(low).connect(squeeze); crackle.start();

    const tone = (type, midi, at, len, vol, cut, { attack = 0.01, detune = 0, vibrato = 0, fall = 0 } = {}) => {
      const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
      o.type = type; o.frequency.setValueAtTime(hz(midi), at); o.detune.value = detune;
      f.type = "lowpass"; f.frequency.setValueAtTime(cut, at);
      if (fall) f.frequency.exponentialRampToValueAtTime(fall, at + len);
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(vol, at + attack);
      if (vibrato) { g.gain.setValueAtTime(vol, at + Math.max(attack, len * 0.75)); g.gain.exponentialRampToValueAtTime(0.0001, at + len + 0.08); }
      else g.gain.exponentialRampToValueAtTime(0.0001, at + len);
      if (vibrato && len > 0.4) {
        const v = ctx.createOscillator(), amt = ctx.createGain();
        v.frequency.value = 5.2; amt.gain.setValueAtTime(0, at + 0.2); amt.gain.linearRampToValueAtTime(vibrato, at + Math.min(len, 0.7));
        v.connect(amt).connect(o.detune); v.start(at); v.stop(at + len + 0.1);
      }
      o.connect(f).connect(g).connect(dry);
      o.start(at); o.stop(at + len + 0.12);
    };
    const noise = (at, len, vol, type, freq) => {
      const s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter();
      s.buffer = hiss; f.type = type; f.frequency.value = freq;
      g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.0001, at + len);
      s.connect(f).connect(g).connect(dry); s.start(at, Math.random() * 0.5, len + 0.02);
    };
    return {
      master,
      bass: (m, at, len, v = 0.3) => tone("triangle", m, at, len, v, 520, { attack: 0.015 }),
      /* 電鋼琴：正弦加一點高八度，尾音慢慢消失 */
      keys: (m, at, len, v = 0.06) => { tone("sine", m, at, len + 0.5, v, 4000); tone("triangle", m + 12, at, Math.min(0.35, len), v * 0.25, 3000); },
      sax: (m, at, len, v = 0.08) => { tone("sawtooth", m, at, len, v, 900 + m * 14, { attack: 0.045, vibrato: 14, fall: 800 }); tone("square", m, at, len, v * 0.3, 1100, { attack: 0.05, detune: 6, vibrato: 14 }); },
      kick: (at, v = 0.2) => tone("sine", 33, at, 0.16, v, 300),
      hat: (at, v = 0.03) => noise(at, 0.05, v, "highpass", 7000),
      brush: (at, v = 0.05) => noise(at, 0.16, v, "bandpass", 2600),
    };
  }

  /* 把某一拍裡的所有聲音排進去；t(拍) 換算成時間 */
  function playBeat(b, rec, n, t, sec, solo) {
    const i = ((n % LOOP) + LOOP) % LOOP, beat = i % 4, [root, kind] = rec.chords[i >> 2], off = rec.swing;
    const chord = (at, len, v) => TONES[kind].forEach((s, k) => b.keys((root < 41 ? root + 24 : root + 12) + s, t(at) + k * 0.008, len * sec, v));
    if (rec.bass === "walk") {
      b.bass(rec.walk[i], t(n), sec * 0.92);
      if (beat === 1 || beat === 3) b.brush(t(n));
      b.hat(t(n)); if (beat % 2) b.hat(t(n + off), 0.02);
      if (beat === 0) chord(n + off, 0.5, 0.045); if (beat === 2) chord(n + (i % 8 > 3 ? 0 : off), 0.8, 0.04);
    } else if (rec.bass === "bossa") {
      if (beat === 0) { b.bass(root, t(n), sec * 1.4); b.bass(root + 7, t(n + 1.5), sec * 0.45, 0.22); }
      if (beat === 2) { b.bass(root + 7, t(n), sec * 1.4); b.bass(root, t(n + 1.5), sec * 0.45, 0.22); }
      if (beat % 2 === 0) b.kick(t(n), 0.12);
      b.hat(t(n), 0.022); b.hat(t(n + 0.5), 0.014);
      if (beat === 0) chord(n, 0.7, 0.042); if (beat === 1) chord(n + 0.5, 0.5, 0.036); if (beat === 3) chord(n, 0.9, 0.036);
    } else {
      if (beat === 0) b.bass(root, t(n), sec * 1.9); if (beat === 2) b.bass(root + 7, t(n), sec * 1.6, 0.22);
      if (beat % 2) b.brush(t(n), 0.035); b.hat(t(n), 0.012);
      if (beat === 0) chord(n, 2.6, 0.042); if (beat === 2) chord(n + off, 0.9, 0.028);
    }
    /* 旋律兩輪休一輪，才不會聽膩；有人在吹薩克斯風時也讓出位置 */
    if (Math.floor(n / LOOP) % 3 === 2) return;
    for (const [when, midi, len] of rec.lead) if (Math.floor(when) === i && t(n + when - i) >= solo) b[rec.voice](midi, t(n + when - i), len * sec, rec.voice === "sax" ? 0.06 : 0.11);
  }

  /* 即興一句：沿著當下和弦的音階上下走，最後停在和弦音。回傳 [第幾拍, 音高, 幾拍長] */
  function lick(rec, from, rand = Math.random) {
    const chordAt = (n) => rec.chords[(((Math.floor(n) % LOOP) + LOOP) % LOOP) >> 2];
    const near = (n, target, only) => {
      const [root, kind] = chordAt(n), set = only ? [0, ...TONES[kind].slice(0, 2)] : SCALE[kind];
      let best = target;
      for (let d = 0; d < 12; d++) for (const m of [target + d, target - d]) if (set.some((s) => (m - root - s) % 12 === 0)) { best = m; return best; }
      return best;
    };
    const out = [], count = 5 + Math.floor(rand() * 4);
    let at = from, midi = 62 + Math.floor(rand() * 8), dir = rand() < 0.65 ? 1 : -1;
    for (let k = 0; k < count; k++) {
      midi = near(at, midi, false);
      const whole = rand() < 0.22, len = whole ? 1 : at % 1 ? 1 - rec.swing : rec.swing;
      out.push([at, midi, len * 0.95]);
      at = whole ? at + 1 : at % 1 ? Math.floor(at) + 1 : at + rec.swing;
      if (midi > 78) dir = -1; else if (midi < 62) dir = 1; else if (rand() < 0.22) dir = -dir;
      midi += dir * (2 + Math.floor(rand() * 3));
    }
    out.push([at, near(at, midi, true), 1.6]);
    return out;
  }

  /* ===== 播放狀態。只記在這個分頁：關掉分頁就回到安靜 ===== */
  const now = () => Date.now() / 1000;
  const S = { on: false, id: "", since: 0 };
  try { Object.assign(S, JSON.parse(sessionStorage.getItem("music") || "{}")); } catch {}
  if (!RECORDS.some((r) => r.id === S.id)) S.on = false;
  const save = () => { try { sessionStorage.setItem("music", JSON.stringify(S)); } catch {} };
  const record = () => RECORDS.find((r) => r.id === S.id) || RECORDS[0];
  /* 依台灣現在幾點選第一張 */
  const today = () => { const h = (new Date().getUTCHours() + 8) % 24; return h >= 5 && h < 11 ? "morning" : h >= 11 && h < 18 ? "noon" : "night"; };

  const heard = [];
  const changed = () => { paint(); for (const fn of heard) fn(); };
  let ctx = null, b = null, timer = 0, next = 0, zero = 0, solo = 0;
  function open() {
    if (ctx) return true;
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return false; }
    b = band(ctx);
    ctx.onstatechange = () => { if (ctx.state === "running" && S.on) sync(); changed(); };
    return true;
  }
  /* 對齊：把「從開始到現在過了幾秒」換成這次的音訊時間 */
  function sync() {
    const sec = 60 / record().bpm;
    zero = ctx.currentTime - (now() - S.since);
    next = Math.max(0, Math.ceil((now() - S.since + 0.06) / sec));
  }
  function pump() {
    if (!S.on || ctx.state !== "running") return;
    const rec = record(), sec = 60 / rec.bpm, t = (n) => zero + n * sec;
    /* 電腦休眠後醒來會落後很多，直接跳到現在 */
    if (t(next) < ctx.currentTime - 0.2) sync();
    while (t(next) < ctx.currentTime + 0.45) { playBeat(b, rec, next, (n) => Math.max(ctx.currentTime, t(n)), sec, solo); next++; }
  }
  const fade = (to, len) => { const g = b.master.gain, at = ctx.currentTime; g.cancelScheduledValues(at); g.setValueAtTime(g.value, at); g.linearRampToValueAtTime(to, at + len); };
  function start() {
    if (!open()) return;
    ctx.resume();
    sync(); fade(1.2, 0.8);
    clearInterval(timer);
    timer = setInterval(pump, 100);
    pump();
  }
  function play(id = S.id || today()) {
    /* 換唱片：先把上一張已經排好的聲音關掉 */
    if (ctx) { const old = b; fade(0, 0.12); setTimeout(() => old.master.disconnect(), 400); b = band(ctx); }
    Object.assign(S, { on: true, id, since: now() + 0.15 });
    solo = 0;
    save(); start(); changed();
  }
  function stop() {
    S.on = false;
    save(); clearInterval(timer);
    if (ctx) { const old = b; fade(0, 0.5); setTimeout(() => old.master.disconnect(), 700); b = band(ctx); }
    changed();
  }
  /* 唱機：第一次放符合現在時段的，再點換下一張，三張聽完就停 */
  let turns = 0;
  function flip() {
    if (!S.on) { turns = 1; return play(today()); }
    if (turns >= RECORDS.length) { turns = 0; return stop(); }
    turns = Math.max(1, turns) + 1;
    play(RECORDS[(RECORDS.indexOf(record()) + 1) % RECORDS.length].id);
  }
  /* 薩克斯風：有音樂就從下一個半拍接進去，沒有就自己吹一句 */
  function jam() {
    if (!open()) return;
    ctx.resume();
    if (solo > ctx.currentTime + 0.3) return;
    const live = S.on && ctx.state === "running", rec = live ? record() : RECORDS[2], sec = 60 / (live ? rec.bpm : 100);
    if (!live) fade(1.2, 0.02);
    const base = live ? zero : ctx.currentTime + 0.12, from = live ? Math.ceil((ctx.currentTime + 0.08 - zero) / sec) : 0;
    const notes = lick(rec, from);
    for (const [at, midi, len] of notes) b.sax(midi, base + at * sec, len * sec, 0.1);
    solo = base + (notes.at(-1)[0] + 1.8) * sec;
  }

  /* ===== 導覽列的開關 ===== */
  const knob = document.getElementById("music");
  const LABEL = { en: ["Play music", "Stop music"], zh: ["播放音樂", "關掉音樂"] };
  const sounding = () => S.on && !!ctx && ctx.state === "running";
  function paint() {
    if (!knob) return;
    knob.setAttribute("aria-pressed", String(S.on));
    knob.classList.toggle("is-live", sounding());
    knob.title = LABEL[window.siteLang?.() || "en"][Number(S.on)];
    knob.setAttribute("aria-label", knob.title);
  }
  knob?.addEventListener("click", () => {
    if (S.on && !sounding()) return start();      // 換頁後還在等瀏覽器放行：這一下是要它響，不是要關
    if (S.on) { turns = 0; stop(); } else { turns = 1; play(today()); }
  });
  addEventListener("site:lang", paint);
  if (S.on) {
    start();
    /* 有些瀏覽器換頁後要再碰一下畫面才准出聲 */
    const wake = (e) => {
      if (knob?.contains(e.target)) return;
      for (const type of ["pointerup", "keydown"]) removeEventListener(type, wake);
      if (S.on && !sounding()) start();
    };
    for (const type of ["pointerup", "keydown"]) addEventListener(type, wake);
  }
  document.addEventListener("visibilitychange", () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else ctx.resume();
  });
  paint();

  return { get on() { return S.on; }, get id() { return S.id; }, play, stop, flip, jam, onChange: (fn) => heard.push(fn), sounding, parts: { RECORDS, band, playBeat, lick } };
})();
