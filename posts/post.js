/* 文章頁：請求點陣圖。語言切換在 nav.js */
for (const box of document.querySelectorAll(".dots")) {
  const [on, total] = [Number(box.dataset.on), Number(box.dataset.total)];
  box.replaceChildren(...Array.from({ length: total }, (_, i) => {
    const dot = document.createElement("i");
    if (i < on) dot.className = "on";
    return dot;
  }));
}
