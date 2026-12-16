/*
 * Guidet tidtaker for yoga, strekk og pust.
 * Player.sequence(el, { programs: { navn: [{t, d, s}] } })
 * Player.breath(el, { patterns: { navn: [[tekst, sek, skala], ...] } })
 */
(function () {
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = s => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
  let actx = null, soundOn = true;
  function bell(freq, dur) {
    if (!soundOn) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = "sine"; o.frequency.value = freq || 660;
      g.gain.setValueAtTime(0.0001, actx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.25, actx.currentTime + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + (dur || 1.2));
      o.connect(g); g.connect(actx.destination); o.start(); o.stop(actx.currentTime + (dur || 1.2));
    } catch (e) {}
  }
  function soundToggle() {
    return `<label class="check" style="justify-content:center"><input type="checkbox" class="snd" checked> Lyd ved bytte</label>`;
  }

  function sequence(root, cfg) {
    const names = Object.keys(cfg.programs);
    root.innerHTML = `
      ${names.length > 1 ? `<div class="mode-switch">${names.map((n, i) => `<button type="button" data-p="${esc(n)}" class="${i ? "" : "on"}">${esc(n)}</button>`).join("")}</div>` : ""}
      <div class="player card">
        <p class="pl-count note"></p>
        <h3 class="pl-title"></h3>
        <p class="pl-desc"></p>
        <div class="pl-time"></div>
        <div class="bar-track"><div class="bar-fill pl-bar" style="width:0"></div></div>
        <div class="actions" style="justify-content:center">
          <button type="button" class="btn subtle pl-prev">◀ Forrige</button>
          <button type="button" class="btn pl-play">Start</button>
          <button type="button" class="btn subtle pl-next">Neste ▶</button>
        </div>
        ${soundToggle()}
        <p class="pl-nexttxt note"></p>
      </div>
      <h3 style="margin-top:22px">Hele programmet</h3>
      <ol class="pl-list"></ol>`;
    const $ = s => root.querySelector(s);
    let prog, idx = 0, left = 0, timer = null;
    function load(name) {
      prog = cfg.programs[name]; stop(); idx = 0; show();
      const total = prog.reduce((a, s) => a + s.s, 0);
      $(".pl-list").innerHTML = prog.map((s, i) => `<li data-i="${i}"><b>${esc(s.t)}</b> <span class="note">(${s.s < 60 ? s.s + " sek" : fmt(s.s) + " min"})</span><br><span class="note">${esc(s.d)}</span></li>`).join("") + `<p class="note">Total tid: ca. ${Math.round(total / 60)} min</p>`;
      $(".pl-list").querySelectorAll("li").forEach(li => li.onclick = () => { idx = +li.dataset.i; show(); });
    }
    function show() {
      const s = prog[idx];
      left = s.s;
      $(".pl-count").textContent = `Øvelse ${idx + 1} av ${prog.length}`;
      $(".pl-title").textContent = s.t;
      $(".pl-desc").textContent = s.d;
      $(".pl-nexttxt").textContent = prog[idx + 1] ? "Neste: " + prog[idx + 1].t : "Siste øvelse";
      root.querySelectorAll(".pl-list li").forEach((li, i) => li.classList.toggle("now", i === idx));
      tick(0);
    }
    function tick(d) {
      left = Math.max(0, left - d);
      $(".pl-time").textContent = fmt(Math.ceil(left));
      $(".pl-bar").style.width = (100 - left / prog[idx].s * 100) + "%";
    }
    let last = 0;
    function loop(t) {
      if (!timer) return;
      const d = last ? (t - last) / 1000 : 0; last = t;
      tick(d);
      if (left <= 0) {
        if (idx < prog.length - 1) { idx++; bell(660); show(); }
        else { bell(520, 2.5); stop(); $(".pl-title").textContent = "Ferdig! Godt jobbet 🌿"; $(".pl-desc").textContent = "Kjenn etter hvordan kroppen har det nå."; return; }
      }
      timer = requestAnimationFrame(loop);
    }
    function start() { if (timer) return; last = 0; $(".pl-play").textContent = "Pause"; bell(660, .6); timer = requestAnimationFrame(loop); }
    function stop() { if (timer) cancelAnimationFrame(timer); timer = null; $(".pl-play").textContent = "Start"; }
    $(".pl-play").onclick = () => timer ? stop() : start();
    $(".pl-next").onclick = () => { if (idx < prog.length - 1) { idx++; show(); } };
    $(".pl-prev").onclick = () => { if (idx > 0) { idx--; show(); } };
    $(".snd").onchange = e => soundOn = e.target.checked;
    root.querySelectorAll("[data-p]").forEach(b => b.onclick = () => {
      root.querySelectorAll("[data-p]").forEach(x => x.classList.toggle("on", x === b));
      load(b.dataset.p);
    });
    load(names[0]);
  }

  function breath(root, cfg) {
    const names = Object.keys(cfg.patterns);
    root.innerHTML = `
      <div class="mode-switch">${names.map((n, i) => `<button type="button" data-p="${esc(n)}" class="${i ? "" : "on"}">${esc(n)}</button>`).join("")}</div>
      <div class="player card">
        <p class="br-desc note"></p>
        <div class="br-stage"><div class="br-circle"></div><div class="br-text">Klar</div><div class="br-sec"></div></div>
        <div class="actions" style="justify-content:center;align-items:center">
          <label for="br-min" class="note">Varighet</label>
          <select id="br-min" style="width:auto"><option value="1">1 min</option><option value="3" selected>3 min</option><option value="5">5 min</option><option value="10">10 min</option></select>
          <button type="button" class="btn br-play">Start</button>
        </div>
        ${soundToggle()}
        <p class="br-left note"></p>
      </div>`;
    const $ = s => root.querySelector(s);
    let pat, phase = 0, pleft = 0, total = 0, timer = null, last = 0;
    const circle = $(".br-circle");
    function load(n) {
      stop(); pat = cfg.patterns[n];
      $(".br-desc").textContent = (cfg.desc && cfg.desc[n]) || "";
      $(".br-text").textContent = "Klar"; $(".br-sec").textContent = "";
      circle.style.transition = "none"; circle.style.transform = "scale(.45)";
    }
    function setPhase(i) {
      phase = i; const [txt, sec, sc] = pat[i];
      pleft = sec;
      $(".br-text").textContent = txt;
      circle.style.transition = `transform ${sec}s ease-in-out`;
      circle.style.transform = `scale(${sc})`;
      if (soundOn && sec > 0) bell(txt.startsWith("Pust inn") ? 520 : txt.startsWith("Pust ut") ? 392 : 460, .5);
    }
    function loop(t) {
      if (!timer) return;
      const d = last ? (t - last) / 1000 : 0; last = t;
      pleft -= d; total -= d;
      $(".br-sec").textContent = Math.max(1, Math.ceil(pleft));
      $(".br-left").textContent = "Gjenstår: " + fmt(Math.max(0, Math.ceil(total)));
      if (pleft <= 0) {
        if (total <= 0 && phase === pat.length - 1) { stop(); $(".br-text").textContent = "Ferdig 🌿"; $(".br-sec").textContent = ""; bell(520, 2.5); return; }
        setPhase((phase + 1) % pat.length);
      }
      timer = requestAnimationFrame(loop);
    }
    function start() { total = +$("#br-min").value * 60; last = 0; $(".br-play").textContent = "Stopp"; setPhase(0); timer = requestAnimationFrame(loop); }
    function stop() { if (timer) cancelAnimationFrame(timer); timer = null; $(".br-play").textContent = "Start"; $(".br-left").textContent = ""; circle.style.transition = "transform 1s"; circle.style.transform = "scale(.45)"; }
    $(".br-play").onclick = () => timer ? (stop(), $(".br-text").textContent = "Klar", $(".br-sec").textContent = "") : start();
    $(".snd").onchange = e => soundOn = e.target.checked;
    root.querySelectorAll("[data-p]").forEach(b => b.onclick = () => {
      root.querySelectorAll("[data-p]").forEach(x => x.classList.toggle("on", x === b)); load(b.dataset.p);
    });
    load(names[0]);
  }
  window.Player = { sequence, breath };
})();
