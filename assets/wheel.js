/*
 * Hjulverktøy (helsehjul / livshjul)
 * Bruk: Wheel.init({ key, title, areas: [{ name, hint, color }], questions: [...] })
 * Lagrer svar i nettleseren (localStorage).
 */
(function () {
  const MAX = 10;
  const SIZE = 520, C = SIZE / 2, R = 190;

  function store(key) {
    return {
      load() {
        try { return JSON.parse(localStorage.getItem(key)) || null; } catch (e) { return null; }
      },
      save(v) {
        try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {}
      },
      clear() {
        try { localStorage.removeItem(key); } catch (e) {}
      }
    };
  }

  function el(tag, attrs, parent) {
    const ns = "http://www.w3.org/2000/svg";
    const n = document.createElementNS(ns, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }

  function init(cfg) {
    const db = store("verktoy-" + cfg.key);
    const n = cfg.areas.length;
    const saved = db.load() || {};
    const state = {
      now: saved.now || cfg.areas.map(() => 5),
      desired: saved.desired || cfg.areas.map(() => null),
      notes: saved.notes || {},
      date: saved.date || null
    };
    let mode = "now";

    const angle = i => (-Math.PI / 2) + (i * 2 * Math.PI / n);
    const pt = (i, v) => [C + Math.cos(angle(i)) * R * v / MAX, C + Math.sin(angle(i)) * R * v / MAX];

    /* ---------- SVG ---------- */
    const svg = el("svg", { viewBox: `-85 0 ${SIZE + 170} ${SIZE}`, role: "img", "aria-label": cfg.title });
    document.getElementById("wheel").appendChild(svg);

    // sektorer i farge (svak bakgrunn)
    cfg.areas.forEach((a, i) => {
      const a0 = angle(i) - Math.PI / n, a1 = angle(i) + Math.PI / n;
      const d = `M${C},${C} L${C + Math.cos(a0) * R},${C + Math.sin(a0) * R} A${R},${R} 0 0 1 ${C + Math.cos(a1) * R},${C + Math.sin(a1) * R} Z`;
      el("path", { d, fill: a.color, "fill-opacity": 0.09 }, svg);
    });
    // ringer
    for (let v = 2; v <= MAX; v += 2) {
      el("circle", { cx: C, cy: C, r: R * v / MAX, fill: "none", stroke: "#dfe5e2", "stroke-width": v === MAX ? 1.5 : 1 }, svg);
      el("text", { x: C + 4, y: C - R * v / MAX + 12, "font-size": 10, fill: "#9aa6a1" }, svg).textContent = v;
    }
    // eiker og etiketter
    cfg.areas.forEach((a, i) => {
      const [x, y] = pt(i, MAX);
      el("line", { x1: C, y1: C, x2: x, y2: y, stroke: "#dfe5e2" }, svg);
      const [lx, ly] = pt(i, MAX + 1.4);
      const t = el("text", {
        x: lx, y: ly, "text-anchor": Math.abs(lx - C) < 8 ? "middle" : (lx > C ? "start" : "end"),
        "dominant-baseline": "middle", "font-size": 14, fill: "#23302c"
      }, svg);
      const words = a.name.split(" ");
      if (words.length > 1 && a.name.length > 12) {
        const half = Math.ceil(words.length / 2);
        [words.slice(0, half).join(" "), words.slice(half).join(" ")].forEach((line, k) => {
          const ts = el("tspan", { x: lx, dy: k === 0 ? "-0.55em" : "1.15em" }, t);
          ts.textContent = line;
        });
      } else t.textContent = a.name;
    });

    const desiredPoly = el("polygon", { fill: "none", stroke: "#c4506f", "stroke-width": 2.5, "stroke-dasharray": "7 5" }, svg);
    const nowPoly = el("polygon", { fill: "#4f6130", "fill-opacity": 0.18, stroke: "#4f6130", "stroke-width": 2.5, "stroke-linejoin": "round" }, svg);
    const desiredDots = [], nowDots = [];
    cfg.areas.forEach((a, i) => {
      desiredDots.push(el("circle", { r: 8, fill: "#fff", stroke: "#c4506f", "stroke-width": 3, cursor: "grab" }, svg));
    });
    cfg.areas.forEach((a, i) => {
      nowDots.push(el("circle", { r: 10, fill: a.color, stroke: "#fff", "stroke-width": 3, cursor: "grab" }, svg));
    });

    /* ---------- Glidebrytere ---------- */
    const list = document.getElementById("sliders");
    const sliders = [], outputs = [];
    cfg.areas.forEach((a, i) => {
      const row = document.createElement("div");
      row.className = "slider-row";
      row.innerHTML = `<span class="dot" style="background:${a.color}"></span>
        <label for="s${i}">${a.name}${a.hint ? `<small>${a.hint}</small>` : ""}</label>
        <output></output>
        <input type="range" id="s${i}" min="1" max="10" step="1">`;
      list.appendChild(row);
      const s = row.querySelector("input");
      s.addEventListener("input", () => { setVal(i, +s.value); });
      sliders.push(s); outputs.push(row.querySelector("output"));
    });

    /* ---------- Refleksjonsfelt ---------- */
    const notesBox = document.getElementById("notes");
    (cfg.questions || []).forEach((q, i) => {
      const f = document.createElement("div");
      f.className = "field";
      f.innerHTML = `<label for="q${i}">${q}</label><textarea id="q${i}" rows="3"></textarea>`;
      notesBox.appendChild(f);
      const ta = f.querySelector("textarea");
      ta.value = state.notes[i] || "";
      ta.addEventListener("input", () => { state.notes[i] = ta.value; persist(); });
    });

    /* ---------- Logikk ---------- */
    const savedMsg = document.getElementById("saved");
    let tmr;
    function persist() {
      state.date = new Date().toISOString();
      db.save(state);
      if (savedMsg) {
        savedMsg.classList.add("show");
        clearTimeout(tmr);
        tmr = setTimeout(() => savedMsg.classList.remove("show"), 1200);
      }
    }

    function setVal(i, v) {
      v = Math.max(1, Math.min(MAX, Math.round(v)));
      if (mode === "now") state.now[i] = v; else state.desired[i] = v;
      render(); persist();
    }

    function render() {
      nowPoly.setAttribute("points", state.now.map((v, i) => pt(i, v).join(",")).join(" "));
      state.now.forEach((v, i) => { const [x, y] = pt(i, v); nowDots[i].setAttribute("cx", x); nowDots[i].setAttribute("cy", y); });
      const hasDesired = state.desired.some(v => v != null);
      desiredPoly.style.display = hasDesired ? "" : "none";
      desiredPoly.setAttribute("points", state.desired.map((v, i) => pt(i, v ?? state.now[i]).join(",")).join(" "));
      state.desired.forEach((v, i) => {
        const [x, y] = pt(i, v ?? state.now[i]);
        desiredDots[i].setAttribute("cx", x); desiredDots[i].setAttribute("cy", y);
        desiredDots[i].style.display = (mode === "desired" || v != null) ? "" : "none";
      });
      // Den aktive modusen sine prikker skal ligge øverst
      nowDots.forEach(d => d.style.pointerEvents = mode === "now" ? "" : "none");
      desiredDots.forEach(d => d.style.pointerEvents = mode === "desired" ? "" : "none");
      sliders.forEach((s, i) => {
        const v = mode === "now" ? state.now[i] : (state.desired[i] ?? state.now[i]);
        s.value = v; outputs[i].textContent = v;
      });
    }

    // Dra prikker
    let drag = null;
    function svgPoint(e) {
      const r = svg.getBoundingClientRect();
      return [(e.clientX - r.left) * (SIZE + 170) / r.width - 85, (e.clientY - r.top) * SIZE / r.height];
    }
    function startDrag(i, which) {
      return e => {
        if (which !== mode) return;
        drag = i; e.preventDefault();
        svg.setPointerCapture && svg.setPointerCapture(e.pointerId);
      };
    }
    nowDots.forEach((d, i) => d.addEventListener("pointerdown", startDrag(i, "now")));
    desiredDots.forEach((d, i) => d.addEventListener("pointerdown", startDrag(i, "desired")));
    svg.addEventListener("pointermove", e => {
      if (drag === null) return;
      const [x, y] = svgPoint(e);
      const a = angle(drag);
      const proj = (x - C) * Math.cos(a) + (y - C) * Math.sin(a);
      setVal(drag, proj / R * MAX);
    });
    const end = () => { drag = null; };
    svg.addEventListener("pointerup", end);
    svg.addEventListener("pointercancel", end);
    // Klikk i en sektor flytter nærmeste prikk dit
    svg.addEventListener("pointerdown", e => {
      if (e.target.tagName === "circle" && e.target.getAttribute("r") !== null && (nowDots.includes(e.target) || desiredDots.includes(e.target))) return;
      const [x, y] = svgPoint(e);
      const dist = Math.hypot(x - C, y - C);
      if (dist > R * 1.05) return;
      let ang = Math.atan2(y - C, x - C) + Math.PI / 2;
      if (ang < 0) ang += 2 * Math.PI;
      const i = Math.round(ang / (2 * Math.PI / n)) % n;
      drag = i;
      svg.setPointerCapture && svg.setPointerCapture(e.pointerId);
      setVal(i, Math.max(1, dist / R * MAX));
    });

    // Modusbryter
    document.querySelectorAll("[data-mode]").forEach(b => {
      b.addEventListener("click", () => {
        mode = b.dataset.mode;
        document.querySelectorAll("[data-mode]").forEach(x => x.classList.toggle("on", x === b));
        document.body.classList.toggle("mode-desired", mode === "desired");
        if (mode === "desired") {
          state.desired = state.desired.map((v, i) => v ?? state.now[i]);
          persist();
        }
        // flytt aktive prikker øverst
        (mode === "now" ? nowDots : desiredDots).forEach(d => svg.appendChild(d));
        render();
      });
    });

    /* ---------- Eksport ---------- */
    function asText() {
      const d = new Date();
      let t = `${cfg.title}\nDato: ${d.toLocaleDateString("nb-NO")}\n\n`;
      const hasDesired = state.desired.some(v => v != null);
      cfg.areas.forEach((a, i) => {
        t += `${a.name}: ${state.now[i]}/10`;
        if (hasDesired && state.desired[i] != null) t += `  (ønsket: ${state.desired[i]}/10)`;
        t += "\n";
      });
      const avg = state.now.reduce((s, v) => s + v, 0) / n;
      t += `\nGjennomsnitt nå: ${avg.toFixed(1)}\n`;
      (cfg.questions || []).forEach((q, i) => {
        if (state.notes[i]) t += `\n${q}\n${state.notes[i]}\n`;
      });
      return t;
    }
    const $ = id => document.getElementById(id);
    $("btn-reset") && $("btn-reset").addEventListener("click", () => {
      if (!confirm("Vil du nullstille hjulet og notatene dine?")) return;
      db.clear();
      state.now = cfg.areas.map(() => 5);
      state.desired = cfg.areas.map(() => null);
      state.notes = {};
      notesBox.querySelectorAll("textarea").forEach(t => t.value = "");
      render();
    });
    $("btn-download") && $("btn-download").addEventListener("click", () => {
      const blob = new Blob([asText()], { type: "text/plain;charset=utf-8" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = cfg.key + "-" + new Date().toISOString().slice(0, 10) + ".txt";
      document.body.appendChild(a); a.click(); a.remove();
    });
    $("btn-email") && $("btn-email").addEventListener("click", () => {
      const to = window.SITE_EMAIL || "";
      location.href = `mailto:${to}?subject=${encodeURIComponent(cfg.title)}&body=${encodeURIComponent(asText())}`;
    });
    $("btn-print") && $("btn-print").addEventListener("click", () => window.print());

    render();
  }

  window.Wheel = { init };
})();
