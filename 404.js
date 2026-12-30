/* 走錯路：空房間裡只有貓，點牠會跑出去帶路回首頁。房間和貓的畫法在 studio.js */
(() => {
  const p = pen($("lost-room"));
  let x = 70, tick = 0, running = 0;
  const paint = () => {
    drawShell(p, dayPart(taipei()) === "night");
    drawRug(p, 34, 92);
    drawCat(p, x, 88, running ? "run" + tick % 2 : "sit", tick);
  };
  paint();
  if (!reduceMotion) setInterval(() => { if (!running && !document.hidden) { tick++; paint(); } }, 600);
  $("lost").addEventListener("click", (e) => {
    if (reduceMotion || e.ctrlKey || e.metaKey || e.shiftKey) return;   // 照一般連結處理
    e.preventDefault();
    if (running) return;
    running = setInterval(() => {
      tick++; x -= 8; paint();
      if (x < -24) { clearInterval(running); location.href = $("lost").href; }
    }, 70);
  });
  /* 按上一頁回來時，貓要坐回原位 */
  addEventListener("pageshow", (e) => { if (e.persisted) { running = 0; x = 70; paint(); } });
})();
