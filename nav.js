/* 所有頁面共用，放在 <head> 而且不加 defer：畫面出來之前就決定好語言，換頁時才不會先閃一下另一種語言。
   語言優先順序：網址的 #en / #zh → 訪客上次的選擇 → 英文。
   兩種語言的文字都寫在頁面裡（lang="en" 和 lang="zh-Hant"），由 nav.css 只顯示其中一種。 */
(() => {
  const root = document.documentElement;
  const known = (l) => l === "en" || l === "zh";
  let lang = "en";
  const save = () => { try { localStorage.setItem("lang", lang); } catch {} };
  try { const last = localStorage.getItem("lang"); if (known(last)) lang = last; } catch {}
  const fromHash = () => {
    const h = location.hash.slice(1);
    if (!known(h)) return false;
    lang = h;
    save();
    return true;
  };
  const apply = () => {
    root.lang = lang === "zh" ? "zh-Hant" : "en";
    for (const b of document.querySelectorAll(".site-nav [data-lang]")) b.setAttribute("aria-pressed", String(b.dataset.lang === lang));
    if (root.dataset.zh) document.title = root.dataset[lang];
  };
  window.siteLang = () => lang;
  fromHash();
  apply();
  addEventListener("DOMContentLoaded", () => {
    apply();
    for (const b of document.querySelectorAll(".site-nav [data-lang]")) b.addEventListener("click", () => {
      lang = b.dataset.lang;
      save();
      if (known(location.hash.slice(1))) history.replaceState(null, "", "#" + lang);
      apply();
      dispatchEvent(new Event("site:lang"));
    });
  });
  addEventListener("hashchange", () => { if (fromHash()) { apply(); dispatchEvent(new Event("site:lang")); } });
})();
