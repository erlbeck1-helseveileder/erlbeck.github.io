/*
 * Enkel kodelås for verktøy som bare skal brukes av klienter.
 * NB: Dette er ikke ekte sikkerhet (koden kan finnes i kildekoden),
 * men det holder tilfeldige besøkende utenfor.
 *
 * ENDRE KODEN HER (små og store bokstaver spiller ingen rolle):
 */
window.KLIENTKODE = "helse2026";

(function () {
  const KEY = "klientkode-ok";
  const ok = () => { try { return localStorage.getItem(KEY) === window.KLIENTKODE.toLowerCase(); } catch (e) { return false; } };
  if (ok()) return;
  document.documentElement.classList.add("locked");
  document.addEventListener("DOMContentLoaded", () => {
    const box = document.createElement("div");
    box.className = "lock";
    box.innerHTML = `
      <form class="lock-card" autocomplete="off">
        <div class="lock-icon" aria-hidden="true">🔒</div>
        <h2>Dette verktøyet er for klienter</h2>
        <p>Skriv inn koden du har fått av Louise.</p>
        <input type="text" id="lock-code" aria-label="Kode" placeholder="Kode" autocapitalize="off">
        <p class="lock-err" role="alert"></p>
        <button class="btn" type="submit">Åpne</button>
        <p class="note">Har du ikke kode? <a href="index.html#kontakt">Ta kontakt</a> for en gratis førstesamtale.</p>
      </form>`;
    document.body.appendChild(box);
    const inp = box.querySelector("input");
    inp.focus();
    box.querySelector("form").addEventListener("submit", e => {
      e.preventDefault();
      if (inp.value.trim().toLowerCase() === window.KLIENTKODE.toLowerCase()) {
        try { localStorage.setItem(KEY, window.KLIENTKODE.toLowerCase()); } catch (er) {}
        document.documentElement.classList.remove("locked");
        box.remove();
      } else {
        box.querySelector(".lock-err").textContent = "Feil kode. Prøv igjen.";
        inp.select();
      }
    });
  });
})();
