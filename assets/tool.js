/*
 * Felles motor for skjema-verktøyene.
 * - Lagrer alle felt med id inne i <main> i nettleseren (localStorage)
 * - Knapper: #btn-print, #btn-download, #btn-email, #btn-reset
 * - Tool.list(...) gir en enkel logg der man kan legge til oppføringer
 */
(function () {
  const store = {
    get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  };
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const today = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };

  function labelFor(f) {
    if (f.dataset.label) return f.dataset.label;
    const l = f.id && document.querySelector('label[for="' + f.id + '"]');
    if (l) return (l.firstChild && l.firstChild.textContent || l.textContent).trim();
    return f.getAttribute("aria-label") || f.id;
  }
  function valueText(f) {
    if (f.type === "checkbox") return f.checked ? "✓" : "";
    if (f.tagName === "SELECT") return f.value ? f.options[f.selectedIndex].text : "";
    return f.value;
  }

  let cfg = {}, data = {}, lists = [];

  function fields() {
    return [...document.querySelectorAll("main input[id], main textarea[id], main select[id]")].filter(f => !f.closest("[data-nosave]"));
  }

  function flash() {
    const m = document.getElementById("saved");
    if (!m) return;
    m.classList.add("show"); clearTimeout(m._t);
    m._t = setTimeout(() => m.classList.remove("show"), 1200);
  }

  function save() { store.set(cfg.key, data); flash(); }

  function asText() {
    let t = (cfg.title || document.title) + "\nDato: " + new Date().toLocaleDateString("nb-NO") + "\n";
    let section = null;
    fields().forEach(f => {
      const v = valueText(f);
      if (!v || (f.type === "range" && !data[f.id])) return;
      const sec = f.closest("[data-section]");
      const sname = sec ? sec.dataset.section : "";
      if (sname !== section) { section = sname; if (sname) t += "\n=== " + sname + " ===\n"; }
      t += labelFor(f) + ": " + v + "\n";
    });
    lists.forEach(l => { const x = l.text(); if (x) t += "\n=== " + l.title + " ===\n" + x; });
    if (cfg.summary) { const s = cfg.summary(); if (s) t += "\n=== Oppsummering ===\n" + s + "\n"; }
    return t;
  }

  function init(c) {
    cfg = c;
    data = store.get(cfg.key, {});
    fields().forEach(f => {
      if (f.id in data) { if (f.type === "checkbox") f.checked = !!data[f.id]; else f.value = data[f.id]; }
      const ev = (f.tagName === "SELECT" || f.type === "checkbox" || f.type === "time" || f.type === "date") ? "change" : "input";
      f.addEventListener(ev, () => {
        data[f.id] = f.type === "checkbox" ? f.checked : f.value;
        save();
        cfg.onChange && cfg.onChange();
      });
    });
    const $ = id => document.getElementById(id);
    $("btn-print") && ($("btn-print").onclick = () => window.print());
    $("btn-download") && ($("btn-download").onclick = () => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([asText()], { type: "text/plain;charset=utf-8" }));
      a.download = cfg.key + "-" + today() + ".txt";
      document.body.appendChild(a); a.click(); a.remove();
    });
    $("btn-email") && ($("btn-email").onclick = () => {
      location.href = "mailto:" + (window.SITE_EMAIL || "") + "?subject=" + encodeURIComponent(cfg.title || document.title) + "&body=" + encodeURIComponent(asText());
    });
    $("btn-reset") && ($("btn-reset").onclick = () => {
      if (!confirm("Vil du slette alt du har fylt inn på denne siden?")) return;
      store.del(cfg.key); lists.forEach(l => l.clear());
      data = {};
      fields().forEach(f => { if (f.type === "checkbox") f.checked = false; else if (f.type === "range") f.value = f.defaultValue; else if (f.tagName === "SELECT") f.selectedIndex = 0; else f.value = ""; });
      fields().forEach(f => f.dispatchEvent(new Event("input")));
      store.del(cfg.key); data = {};
      cfg.onChange && cfg.onChange();
    });
    // vis verdien til glidebrytere
    document.querySelectorAll("main input[type=range]").forEach(r => {
      const o = document.querySelector('output[for="' + r.id + '"]');
      if (!o) return;
      const upd = () => o.textContent = r.value;
      r.addEventListener("input", upd); upd();
    });
    cfg.onChange && cfg.onChange();
  }

  /* Logg: liste med oppføringer som legges til fra et skjema */
  function list(o) {
    // o: { key, title, form (element), fields: [ids], render(entry) -> html, onChange }
    const k = "liste-" + o.key;
    let items = store.get(k, []);
    const box = o.listEl;
    function draw() {
      box.innerHTML = items.length ? items.map((it, i) =>
        `<div class="log-item"><div class="log-meta">${esc(it._date)}<button class="log-del" data-i="${i}" title="Slett" aria-label="Slett oppføring">×</button></div>${o.render(it, esc)}</div>`
      ).reverse().join("") : `<p class="note">Ingen oppføringer ennå.</p>`;
      box.querySelectorAll(".log-del").forEach(b => b.onclick = () => {
        if (!confirm("Slette denne oppføringen?")) return;
        items.splice(+b.dataset.i, 1); store.set(k, items); draw(); o.onChange && o.onChange(items);
      });
    }
    function add(extra) {
      const it = Object.assign({ _date: new Date().toLocaleString("nb-NO", { dateStyle: "short", timeStyle: "short" }) }, extra || {});
      o.fields.forEach(id => { const f = document.getElementById(id); it[id] = f.type === "checkbox" ? f.checked : f.value; });
      items.push(it); store.set(k, items); draw(); flash();
      o.fields.forEach(id => { const f = document.getElementById(id); if (f.type === "range") { f.value = f.defaultValue; f.dispatchEvent(new Event("input")); } else if (f.type === "checkbox") f.checked = false; else f.value = ""; });
      o.onChange && o.onChange(items);
    }
    const api = {
      title: o.title,
      items: () => items,
      add,
      clear() { items = []; store.del(k); draw(); o.onChange && o.onChange(items); },
      text() {
        return items.map(it => "\n" + it._date + "\n" + o.fields.map(id => {
          const v = it[id]; if (v === "" || v == null || v === false) return "";
          const f = document.getElementById(id);
          return labelFor(f) + ": " + (v === true ? "✓" : v) + "\n";
        }).join("") + (o.extraText ? o.extraText(it) : "")).join("");
      }
    };
    lists.push(api);
    draw(); o.onChange && o.onChange(items);
    return api;
  }

  window.Tool = { init, list, esc, store, today };
})();
