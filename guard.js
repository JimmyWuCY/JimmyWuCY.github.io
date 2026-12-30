/* 內容不開放複製：擋下複製、右鍵選單和拖走圖片，首頁、文章、快報共用。
   選字由各自的樣式關閉（user-select）。輸入框與連結照常可用，訪客才能貼上問題、複製 Email 和網址。
   這只擋得住隨手複製；截圖和看原始碼擋不了。 */
(() => {
  const at = (e, selector) => (e.target instanceof Element ? e.target : e.target.parentElement)?.closest(selector);
  const FIELD = "input, textarea";
  const block = (type, allowed) => document.addEventListener(type, (e) => { if (!allowed(e)) e.preventDefault(); });

  block("copy", (e) => at(e, FIELD + ', a[href^="mailto:"]'));
  block("contextmenu", (e) => at(e, FIELD + ", a[href]") && !at(e, "img, canvas"));
  block("dragstart", (e) => at(e, FIELD + ", a[href]") && !at(e, "img, canvas"));
})();
