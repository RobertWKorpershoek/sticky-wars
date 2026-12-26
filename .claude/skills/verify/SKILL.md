---
name: verify
description: Controleer Sticky Wars na elke wijziging aan het spel (game.js, view.js, sound.js, index.html, sw.js, simulator) en voordat je commit, een pull request opent of zegt dat iets werkt.
---

# Verify: werkt Sticky Wars nog?

Draai de stappen vanuit de hoofdmap. Zeg pas dat iets werkt als je het hier hebt gezien.

## 1. Controles (altijd, ongeveer 20 seconden)

```
node .claude/skills/verify/check.js --out=/tmp/sticky
```

Controleert syntax en offline-cache, en speelt daarna in Chromium op desktop, telefoon staand en telefoon liggend: kopen, bouwen, onderzoek, pauze, alle levels, winnen, verliezen, opslaan, oude en kapotte saves, knopgrootte en offline starten. Elke `FOUT` moet weg. `LET OP` is een bekend probleem: maak het niet erger.

Ontbreekt Playwright, installeer het buiten de repo: `npm i -g playwright` en `npx playwright install chromium`. `--static` slaat de browser over; dat telt niet als volledige controle.

## 2. Zelf kijken (bij alles wat zichtbaar is)

Open de screenshots uit `--out`. Let op overlappende of afgekapte tekst, leesbaarheid op de telefoon en de papier-en-inkt-stijl. Is je wijziging daar niet op te zien, maak dan zelf een screenshot van precies dat moment.

## 3. Balans (als regels, getallen of bots veranderen)

```
node .claude/skills/verify/balance.js
```

Vergelijkt je werkkopie met `origin/master` (ongeveer 5 minuten; `N=10` is sneller maar grover). Een `!!` is een verschil van 30 punten of meer: bedoeld, of een bijwerking? Verschillen daaronder kunnen toeval zijn. Beslis over één level met meer runs: `N=100 LV=8 node sim2.js prof` (LV telt vanaf 0).

De bots spelen zwakker dan een mens. Ze tonen of iets kapot of veel te sterk is, niet of het leuk is.

## 4. Controle voor je wijziging

- Nieuw gedrag? Voeg er een controle voor toe in `check.js`.
- Bestand toegevoegd of weg? Pas `CORE` aan en verhoog `VERSION` in `sw.js`.
- Opslag veranderd? Bestaande saves moeten blijven werken.
- Klopt de README nog?

Versoepel of verwijder nooit een controle om hem groen te krijgen. Klopt een controle zelf niet, herstel hem en zeg dat erbij.

## Melden

Noem kort wat je draaide, wat eruit kwam en wat je niet hebt kunnen controleren.
