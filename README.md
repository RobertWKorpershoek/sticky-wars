# Sticky Wars

Een kleine lane-strategy browsergame met stickmen. Koop units, bouw gebouwen, doe onderzoek en vernietig de vijandelijke basis. Met elke gewonnen level verdien je punten voor permanente upgrades.

## Spelen

Open `index.html` in een browser, op de computer, tablet of telefoon. Er is geen build en er zijn geen dependencies nodig. Voortgang wordt opgeslagen in `localStorage`.

**Op de computer**

- Scrollen: sleep met de muis over het speelveld, gebruik de pijltjes of A/D, of houd de muis aan de rand van het speelveld
- Klik op de minimap (linksboven in het speelveld) om ernaartoe te springen
- Alle knoppen staan onder het speelveld. Het speelveld schaalt mee met het venster, ook in de hoogte, zodat de knoppen in beeld blijven
- Sneltoetsen: **1-5** units kopen, **Q** Pijlenregen, **spatie** pauze, **X** snelheid

**Op de telefoon en tablet**

- Veeg horizontaal over het speelveld om te scrollen (met wat naloop). Verticaal vegen scrollt gewoon de pagina; inzoomen op het speelveld kan niet, zodat je niet per ongeluk zoomt
- Tik op de minimap om te springen
- Op de telefoon staan de knoppen in tabbladen: **Units**, **Groepen**, **Bouwen** en **Onderzoek**; op een tablet staan ze onder elkaar. Alle knoppen zijn minstens 44 px hoog
- Bovenaan: 🏹 is de Pijlenregen (met aftelling), ⏸ pauze, **x1/x2** de snelheid, de luidspreker het geluid aan/uit en ☰ het menu
- Liggend is het speelveld op de telefoon groter: de knoppen staan dan rechts

**Algemeen**

- Groepen: zet een unittype (of **Alle units**) op **Hold** om bij je torens te verdedigen, of op **Attack** om op te rukken
- **Pijlenregen** (🏹, toets Q): 32 schade aan alle vijanden die in beeld zijn (meer met de upgrade Sterkere units). Daarna 45 s wachten; de eerste keer kan na 15 s
- **Pauze** (⏸, spatie) zet het spel stil; het menu pauzeert het spel ook
- **Snelheid x1/x2** versnelt het spel
- **Geluid aan/uit**: korte geluidseffecten die de browser zelf maakt (geen geluidsbestanden). Het geluid start pas na je eerste klik of tik. De keuze wordt onthouden
- Level, golf en aftelling staan in de balk boven het speelveld. Is daar geen ruimte voor (telefoon, smal venster), dan staan ze rechtsboven in het speelveld

## Als app op je telefoon (ook offline)

Sticky Wars is een installeerbare webapp (`manifest.webmanifest`, `sw.js`, `icons/`). Na het eerste bezoek met internet staat alles in de cache van de telefoon, ook de lettertypen (`fonts/`), dus daarna werkt het spel zonder internet.

1. Zet de map online via https (bijvoorbeeld GitHub Pages, Netlify Drop, Cloudflare Pages of Vercel; alles is statisch, geen build). Een service worker werkt niet vanaf een bestand (`file://`).
2. Open de link op je telefoon en installeer: Chrome → menu → *App installeren*, Safari → delen → *Zet op beginscherm*.
3. Open de app één keer met internet; daarna kan het offline.

Updates: de app toont direct de versie uit de cache en haalt op de achtergrond de nieuwe bestanden op; bij de volgende keer openen zie je de nieuwe versie. Voeg je bestanden toe of haal je er een weg, pas dan de lijst `CORE` aan en verhoog `VERSION` in `sw.js`.

## Inhoud

**Units**

| Unit | Kosten | Nodig | Wat doet hij |
|---|---|---|---|
| Swordsman | 50 | | goedkoop, vecht van dichtbij |
| Archer | 80 | | schiet pijlen (bereik 170) |
| Spearman | 160 | onderzoek | taai, harde steek |
| Mage | 260 | onderzoek | magische bol met schade in een gebied |
| **Monnik** (nieuw) | 120 | onderzoek | geneest de meest gewonde eigen unit in de buurt (12 HP per 1,2 s); blijft achter de frontlinie |

**Nieuwe vijanden**

- **Reus** (vanaf level 7): traag en taai, slaat hard en raakt ook units vlak naast zijn doel. Basis 400 HP; zoals bij alle vijanden komt daar per level en per golf HP bij. Levert veel goud op
- **Katapult** (vanaf level 8): negeert je units, rijdt tot je basis binnen 500 px ligt en beschiet die vanaf daar, net buiten het bereik van je torens (2,5x schade tegen de basis). Val hem aan, of bouw minstens 3 torens en onderzoek **Torens +40% bereik**: dan raken je 3e en 4e toren hem (de eerste twee niet)

**Levels**

| Level | Tijd | Vijand-basis | Nieuw |
|---|---|---|---|
| 1 | ~3 min | 800 | |
| 2 | ~4 min | 1100 | vijandelijke Archers |
| 3 | ~5 min | 1400 | |
| 4 | ~6 min | 1800 | vijandelijke Spearmen |
| 5 | ~8 min | 2400 | vijandelijke Mages |
| 6 | ~10 min | 3200 | |
| 7 | ~11 min | 3800 | elke 4e golf een Reus |
| 8 | ~12 min | 4400 | elke 3e golf een Katapult, elke 6e golf een Reus |
| 9 | ~14 min | 5200 | Eindstrijd: elke 4e golf een Reus en een Katapult |

Komt er voor het eerst een Reus of Katapult aan, dan verschijnt een melding in het speelveld.

**Onderzoek** (nieuw): Ontgrendel Monnik (80 K) en Torens +40% bereik (70 K).

**Permanente upgrades** (nieuw): Taaiere units (+8% HP per punt, max 5).

**Opslag**

- `stickywars`: punten, gehaalde levels, upgrades en (nieuw) je beste tijd per level. Saves van de vorige versie blijven werken: ontbrekende velden krijgen een standaardwaarde, onbekende velden blijven bewaard, en een kapotte save begint gewoon opnieuw
- `stickywars-geluid`: `1` = geluid aan, `0` = uit. Staat los van de voortgang, dus **Reset** verandert het geluid niet

## Bestanden

- `index.html`: opmaak in papier-en-inkt-stijl, ook voor telefoon (tabbladen, liggende indeling)
- `game.js`: data (units, levels, onderzoek, upgrades), spelregels, opslag en knoppen
- `view.js`: tekenen op het canvas (scherp op high-DPI-schermen), camera, muis/touch/toetsen en de game loop
- `sound.js`: geluidseffecten met WebAudio
- `sim2.js`, `simlib.js`: balanssimulator
- `sw.js`, `manifest.webmanifest`, `icons/`: installeerbare app met offline-cache
- `fonts/`: Space Grotesk en Inter (SIL Open Font License, zie de licentiebestanden), zelf gehost zodat ze offline werken

## Balans testen

`sim2.js` speelt alle levels zonder browser met drie bots en toont per level het winpercentage en de gemiddelde tijd van de winsten. De runs worden over alle processorkernen verdeeld.

- `idle` doet niets
- `simple` bouwt markets en torens en koopt alleen Swordsmen en Archers
- `tech` bouwt ook een library en barracks/range, doet onderzoek (ook Monnik en torenbereik; dat laatste vroeg in levels met Katapulten), houdt ongeveer 1 Monnik per 6 units en valt een Katapult aan die bij je basis komt

```
node sim2.js                                   # zonder upgrades
node sim2.js '{"gold":5,"inc":5,"dmg":5}'      # met permanente upgrades
N=20 LV=4 node sim2.js                         # 20 runs, alleen level 5
DBG=1 N=1 LV=0 node sim2.js                    # verloop per 10 s
PRE="LEVELS[6].base=3500" node sim2.js         # wat-als: JavaScript dat vóór elke level draait
```

In PowerShell zet je de variabelen zo (en ruim je ze daarna op). De JSON moet anders gequote worden in PowerShell 7 (`pwsh`) dan in Windows PowerShell 5.1 (`powershell.exe`):

```
$env:N=20; $env:LV=4; node sim2.js '{"gold":3,"inc":3}'      # PowerShell 7
$env:N=20; $env:LV=4; node sim2.js '{\"gold\":3,\"inc\":3}'  # Windows PowerShell 5.1
Remove-Item Env:N, Env:LV
```

Andere variabelen: `J` (aantal parallelle workers, standaard aantal kernen min 1).

Doel van de balans: `idle` verliest alles; `simple` wint de eerste levels maar niet de zwaarste zonder upgrades; `tech` wint alle levels met gematigde upgrades (3 punten in elke upgrade) en de zwaarste levels zijn zonder upgrades niet altijd te winnen.

Resultaat (N=20 per level, winpercentage en gemiddelde tijd van de winsten):

```
zonder upgrades
idle    L1 0% | L2 0% | L3 0% | L4 0% | L5 0% | L6 0% | L7 0% | L8 0% | L9 0%
simple  L1 100% ~3.4m | L2 100% ~3.5m | L3 100% ~3.5m | L4 35% ~4.4m | L5 0% | L6 0% | L7 0% | L8 0% | L9 0%
tech    L1 100% ~3.8m | L2 100% ~3.9m | L3 100% ~3.7m | L4 100% ~4.6m | L5 0% | L6 0% | L7 0% | L8 0% | L9 0%

3 punten in elke upgrade {"gold":3,"inc":3,"kn":3,"cu":3,"cb":3,"dmg":3,"bty":3,"hp":3}
simple  L1 100% ~2m | L2 100% ~2m | L3 100% ~2.1m | L4 100% ~2.1m | L5 5% ~2.3m | L6 0% | L7 0% | L8 5% ~1.5m | L9 0%
tech    L1 100% ~2.2m | L2 100% ~2.2m | L3 100% ~2.2m | L4 100% ~2.4m | L5 100% ~2.6m | L6 95% ~3.3m | L7 90% ~3.3m | L8 90% ~3.8m | L9 75% ~4.5m
```

Met N=20 schommelen de percentages ongeveer 10 punten. Gebruik voor een besluit over één level liever N=100 (`$env:N=100; $env:LV=8`).

## Testen in de browser

De telefoonversie is getest met Playwright in Chromium, vanuit een tijdelijke map buiten de repo (Playwright hoort niet in de repo):

```
npm i playwright
npx playwright install chromium
```

Getest op desktop 1280x800 (DPR 1 en 2) en 853x1200 (laptop op 150%), tablets 768x1024 en 820x1180 (touch), telefoons 320x568, iPhone 13 staand (390x844 en 390x664) en liggend (844x390 en 750x342) en Pixel 7 liggend, met touch-emulatie. De bovenbalk is daarnaast nagemeten op 880x800, 1024x768 (touch), 1280x720, 1366x657, 1536x730 en 1920x1080. Per scherm is gecontroleerd:

- geen fouten in de console, geen horizontale scrollbalk, het speelveld past helemaal in beeld
- level, golf en aftelling zijn altijd volledig te zien (in de bovenbalk of op het speelveld), ook laat in het spel met grote getallen; knoppen in de bovenbalk lopen niet over twee regels
- het canvas is scherp: interne grootte = CSS-grootte x devicePixelRatio
- op touchschermen zijn alle knoppen minstens 44x44 px
- een veeg over het speelveld (echte touch-events via CDP `Input.dispatchTouchEvent`) verschuift de camera; een tik aan de rand start geen randscroll; verticaal vegen verschuift de camera niet; een tik op de minimap springt
- op desktop: slepen met de muis, randscroll en pijltjestoetsen
- tabbladen, geluid aan/uit (bewaard), overwinning- en nederlaagscherm (en een menu dat je net na het einde opent, blijft staan)
- geluid: pas na een klik of tik; een onderbroken geluid (iOS `interrupted`) wordt hervat na een tik of als de pagina weer zichtbaar wordt, zonder foutmeldingen
- oude, kapotte en half ingevulde saves laden zonder fouten
- framerate met ongeveer 100 vechtende units, ook met 4x vertraagde CPU (iPhone-emulatie)

Daarnaast zijn screenshots gemaakt en bekeken.
