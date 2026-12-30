/* 首頁：頭像互動、節日問候、3D 工作室 */
drawHero($("sprite"), 0);

/* 彩蛋：輸入 ↑↑↓↓←→←→BA，或連戳頭像五下，換一套造型 */
const ALT_LOOK = { body: BODY, colors: { ...COLORS, l: "#62b8a5", e: "#62b8a5", w: "#3a3346", W: "#241a29", p: "#6b5668", P: "#4a3b4c", b: "#e2733d" } };
let heroLook = LOOK;
function toggleOutfit() {
  heroLook = heroLook === LOOK ? ALT_LOOK : LOOK;
  drawHero($("sprite"), 0, heroLook);
  window.studioHero?.();
  say(T.outfit, $("poke"));
  SOUND.item();
}
const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
let konami = 0;
addEventListener("keydown", (e) => {
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  konami = k === KONAMI[konami] ? konami + 1 : (k === KONAMI[0] ? 1 : 0);
  if (konami === KONAMI.length) { konami = 0; toggleOutfit(); }
});

/* 點角色會回嘴 */
let pokes = 0;
$("portrait").addEventListener("click", () => {
  pokes++;
  if (pokes % 5 === 0) toggleOutfit();
  else { say(T.poke[(pokes - 1) % T.poke.length], $("poke")); SOUND.pick(); }
  if (hasGsap && !reduceMotion) gsap.fromTo("#portrait", { y: 0 }, { y: -18, duration: 0.18, ease: "power2.out", yoyo: true, repeat: 1 });
});

/* 生日當天打招呼、撒彩帶，撒完就移除 */
onRender(() => { if (costume?.id === "birthday") say(T.birthday, $("poke")); });
if (costume?.id === "birthday" && !reduceMotion) {
  const box = el("div", null, "confetti");
  box.setAttribute("aria-hidden", "true");
  const tints = ["#f2c14e", "#e2733d", "#62b8a5", "#f2a0b0", "#f3e4c8"];
  for (let i = 0; i < 28; i++) {
    const bit = el("i");
    bit.style.left = (i * 37) % 100 + "%";
    bit.style.background = tints[i % tints.length];
    bit.style.animationDelay = (i * 0.37) % 3 + "s";
    bit.style.animationDuration = 2.4 + (i % 5) * 0.4 + "s";
    box.append(bit);
  }
  document.querySelector(".status").append(box);
  setTimeout(() => box.remove(), 17000);
}

initStudio();
drawInventory();   // 圖示在 studio.js，載入後補畫
onRender(renderStudio);
