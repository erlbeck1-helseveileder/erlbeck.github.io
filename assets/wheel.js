/*
 * Hjulverktøy (helsehjul / livshjul)
 * Bruk: Wheel.init({ key, title, areas: [{ name, hint, color }], questions: [...] })
 * Lagrer svar i nettleseren (localStorage).
 */
(function () {
  const MAX = 10;
  const SIZE = 520, C = SIZE / 2, R = 180;

  // Enkle strek-ikoner (24×24)
  const ICONS = {
    helse: '<path d="M12 20s-8-4.6-8-10.2A4.3 4.3 0 0 1 12 7.5a4.3 4.3 0 0 1 8 2.3C20 15.4 12 20 12 20z"/><path d="M5.5 12h3l1.5-3 2.2 5.5 1.6-3.5h4.7"/>',
    smil: '<circle cx="12" cy="12" r="8.5"/><path d="M8.3 14a4.3 4.3 0 0 0 7.4 0"/><path d="M9 9.5v.5M15 9.5v.5"/>',
    energi: '<path d="M13.5 2.5L5.5 13.5h5.5l-1 8 8-11h-5.5z"/>',
    lop: '<circle cx="15.5" cy="4.5" r="1.8"/><path d="M8 9.5l3.5-2 3 1.5 1.5 3.5h3.5"/><path d="M14.5 9l-2.5 5 3.5 2.5-1 5"/><path d="M12 14l-2.5 3.5H5"/>',
    person: '<circle cx="12" cy="8" r="3.5"/><path d="M6 20.5v-2a6 6 0 0 1 12 0v2"/>',
    mane: '<path d="M19.5 14.5A8 8 0 1 1 9.5 4.5a6.3 6.3 0 0 0 10 10z"/><path d="M16.5 4v3M15 5.5h3M19.5 9v2M18.5 10h2"/>',
    ro: '<circle cx="12" cy="4.5" r="2"/><path d="M12 7.5v6"/><path d="M7 12.5l5-3 5 3"/><path d="M5 19.5c2.5-2.5 4.5-3.5 7-3.5s4.5 1 7 3.5"/><path d="M4 19.5h16"/>',
    sosial: '<circle cx="12" cy="7.5" r="2.5"/><circle cx="5.5" cy="9.5" r="2"/><circle cx="18.5" cy="9.5" r="2"/><path d="M7.5 18.5a4.5 4.5 0 0 1 9 0"/><path d="M2.5 18a3.2 3.2 0 0 1 4.5-3.3M21.5 18a3.2 3.2 0 0 0-4.5-3.3"/>',
    sko: '<path d="M2.5 17.5h17.5a1.5 1.5 0 0 0 1.5-1.5c0-2-2.5-3-5.5-3.7l-2.5-4.8-3 1.2-1.5 2.3-6.5-1.5z"/><path d="M10 10.5l1.5 1.5M12 9l1.5 1.5"/>',
    mat: '<path d="M3.5 12.5h17a8.5 8.5 0 0 1-17 0z"/><path d="M9 12.5c0-3 1.5-5.5 4.5-6.5M12.5 12.5c.5-2 2-3.5 4.5-4"/><circle cx="7" cy="10" r="1.5"/>'
  };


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
    const RING = R + 30;
    const VB = [-115, -45, SIZE + 230, SIZE + 95];
    const svg = el("svg", { viewBox: VB.join(" "), role: "img", "aria-label": cfg.title });
    document.getElementById("wheel").appendChild(svg);

    // ringer 1–10 (stiplet) og tall
    for (let v = 1; v <= MAX; v++) {
      el("circle", { cx: C, cy: C, r: R * v / MAX, fill: "none", stroke: "#b9c2bd", "stroke-width": 1, "stroke-dasharray": "2 3" }, svg);
    }
    // skillelinjer mellom områdene
    cfg.areas.forEach((a, i) => {
      const b = angle(i) + Math.PI / n;
      el("line", { x1: C, y1: C, x2: C + Math.cos(b) * RING, y2: C + Math.sin(b) * RING, stroke: "#c9cfcc" }, svg);
    });
    for (let v = 1; v <= MAX; v++) {
      el("text", { x: C, y: C - R * v / MAX + 4, "text-anchor": "middle", "font-size": 10, fill: "#4a5560", stroke: "#fff", "stroke-width": 3, "paint-order": "stroke" }, svg).textContent = v;
    }
    // farget ytterring, ikon og navn
    cfg.areas.forEach((a, i) => {
      const a0 = angle(i) - Math.PI / n, a1 = angle(i) + Math.PI / n;
      el("path", {
        d: `M${C + Math.cos(a0) * RING},${C + Math.sin(a0) * RING} A${RING},${RING} 0 0 1 ${C + Math.cos(a1) * RING},${C + Math.sin(a1) * RING}`,
        fill: "none", stroke: a.color, "stroke-width": 11
      }, svg);
      const ix = C + Math.cos(angle(i)) * RING, iy = C + Math.sin(angle(i)) * RING;
      el("circle", { cx: ix, cy: iy, r: 25, fill: a.color, stroke: "#fff", "stroke-width": 3 }, svg);
      if (a.icon && ICONS[a.icon]) {
        const g = el("g", { transform: `translate(${ix - 14},${iy - 14}) scale(${28 / 24})`, fill: "none", stroke: "#fff", "stroke-width": 1.8, "stroke-linecap": "round", "stroke-linejoin": "round" }, svg);
        g.innerHTML = ICONS[a.icon];
      }
      const LR = RING + 40;
      const lx = C + Math.cos(angle(i)) * LR, ly = C + Math.sin(angle(i)) * LR;
      const cosA = Math.cos(angle(i));
      const t = el("text", {
        x: lx, y: ly, "text-anchor": Math.abs(cosA) < 0.3 ? "middle" : (cosA > 0 ? "start" : "end"),
        "dominant-baseline": "middle", "font-size": 17, "font-weight": 700, fill: a.color
      }, svg);
      const words = a.name.split(" ");
      let lines = [a.name];
      if (a.name.length > 13 && words.length > 1) {
        let best = 1, diff = 1e9;
        for (let k = 1; k < words.length; k++) {
          const d = Math.abs(words.slice(0, k).join(" ").length - words.slice(k).join(" ").length);
          if (d < diff) { diff = d; best = k; }
        }
        lines = [words.slice(0, best).join(" "), words.slice(best).join(" ")];
      }
      const sinA = Math.sin(angle(i));
      const shift = sinA < -0.9 ? -(lines.length - 1) * 1.15 : (sinA > 0.9 ? 0 : -(lines.length - 1) * 0.575);
      lines.forEach((line, k) => {
        el("tspan", { x: lx, dy: (k === 0 ? shift : 1.15) + "em" }, t).textContent = line;
      });
    });

    const desiredPoly = el("polygon", { fill: "none", stroke: "#c4506f", "stroke-width": 2.5, "stroke-dasharray": "7 5" }, svg);
    const nowPoly = el("polygon", { fill: "#1d3a6e", "fill-opacity": 0.14, stroke: "#1d3a6e", "stroke-width": 2.5, "stroke-linejoin": "round" }, svg);
    const desiredDots = [], nowDots = [];
    cfg.areas.forEach(() => {
      desiredDots.push(el("circle", { r: 8, fill: "#fff", stroke: "#c4506f", "stroke-width": 3, cursor: "grab" }, svg));
    });
    cfg.areas.forEach((a) => {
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
      const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
      const q = p.matrixTransform(svg.getScreenCTM().inverse());
      return [q.x, q.y];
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
