/* 彩蛋：F12 主控台的 jimmy 指令，以及切到別的分頁時的標題。所有頁面共用，排在 guard.js 前面。
   窗外煙火和公仔在 studio.js，換裝在 home.js，走錯路的頁面是 404.html。 */
(() => {
  const zh = () => window.siteLang?.() === "zh", pick = (z, e) => (zh() ? z : e);
  const talk = (text) => console.log("%c" + text, "color:#e2733d;font-size:14px;line-height:1.7");

  /* 分頁標題 */
  let title = "", waiting = "";
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { title = document.title; document.title = waiting = pick("貓在等你回來", "The cat is waiting for you"); }
    else if (document.title === waiting) document.title = title;
  });

  /* 房間裡的東西只有首頁有 */
  const inRoom = (go) => () => {
    if (typeof studio === "undefined" || !studio.on) return talk(pick("要在首頁的工作室才看得到，先回首頁再試一次。", "That one lives in the studio. Go to the home page and try again."));
    $("studio").scrollIntoView({ block: "center" });
    go();
  };
  const sound = (go) => () => {
    go();
    if (!Music.on) return talk(pick("音樂停了。", "Music off."));
    /* 還沒碰過頁面時，瀏覽器不准出聲 */
    setTimeout(() => {
      if (Music.sounding()) return;
      talk(pick("點一下頁面，聲音就會出來。", "Click anywhere on the page and the sound will start."));
      addEventListener("pointerup", () => { if (Music.on && !Music.sounding()) Music.play(Music.id); }, { once: true });
    }, 400);
    talk(pick("換唱片了。再輸入一次換下一張。", "Record on. Run it again for the next one."));
  };
  window.jimmy = {
    help() {
      talk(pick(
        "jimmy.cat()     叫貓\njimmy.record()  放唱片，再輸入一次換下一張\njimmy.secret()  一句悄悄話\n\n房間裡還藏了別的：晚上多點幾下窗外，或照順序點那三隻公仔。",
        "jimmy.cat()     call the cat\njimmy.record()  play a record, run it again for the next one\njimmy.secret()  a small secret\n\nThere’s more hidden in the room. Keep tapping the window at night, or try the three figures in order."));
    },
    cat: inRoom(() => { visit(SPOTS.find((s) => s.id === "cat")); talk(pick("喵。", "Meow.")); }),
    record: sound(() => Music.flip()),
    secret() { talk(pick("小時候的夢想是開一間玩具店。長大後，我把它開在瀏覽器裡。", "As a kid I dreamed of opening a toy store. I ended up building one in a browser.")); },
    fireworks: inRoom(() => fireworks()),
    godzilla: inRoom(() => godzilla()),
  };

  /* 打招呼：把角色一格一格印出來，相同顏色的合併 */
  if (typeof LOOK !== "undefined") {
    let text = "";
    const styles = [];
    for (const row of [...LOOK.body, ...LEGS[0]]) {
      for (const [run] of row.matchAll(/(.)\1*/g)) {
        const color = LOOK.colors[run[0]];
        text += "%c" + "  ".repeat(run.length);
        styles.push("font:8px/8px monospace;" + (color ? "background:" + color : ""));
      }
      text += "\n";
    }
    console.log(text, ...styles);
  }
  talk(pick("嗨，你也會打開 F12。輸入 jimmy.help() 看看能做什麼。", "Hi, fellow F12 opener. Type jimmy.help() to see what you can do."));
})();
