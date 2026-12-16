# Helseveileder – nettside med verktøy

Nettsiden publiseres med GitHub Pages: https://erlbeck1-helseveileder.github.io/erlbeck.github.io/

## Sider
- `index.html` – forside med om meg, verktøyoversikt og kontakt
- `helsehjul.html` – Helsehjulet (8 helseområder, nå og ønsket nivå)
- `livshjul.html` – Livshjulet (5 livsstilsområder, nå og ønsket nivå)
- `refleksjon.html` – refleksjons- og utviklingsoppgaver
- `assets/style.css` – farger og utseende
- `assets/wheel.js` – koden for hjulene

## Slik endrer du
- **Tekst om deg og kontaktinfo:** rediger `index.html` (se etter `[Skriv om deg selv her]` og `din.epost@eksempel.no`).
- **Områdene i hjulene:** rediger listen `areas:` nederst i `helsehjul.html` eller `livshjul.html`.
- **E-postknappen:** fyll inn `window.SITE_EMAIL = "din@epost.no";` i hjul-sidene.
- **Farger:** endre variablene øverst i `assets/style.css`.

Svarene til brukerne lagres bare i deres egen nettleser (localStorage).
