# Sticky Wars

Een kleine lane-strategy browsergame met stickmen. Koop units, bouw gebouwen, doe onderzoek en vernietig de vijandelijke basis. Met elke gewonnen level verdien je punten voor permanente upgrades.

## Spelen

Open `index.html` in een browser. Er is geen build en er zijn geen dependencies nodig. Voortgang wordt opgeslagen in `localStorage`.

- Scrollen: pijltjes, A/D of de muis aan de rand van het speelveld
- Sneltoetsen: **1-4** units kopen, **Q** Pijlenregen (schade aan alle vijanden in beeld, 45 s cooldown), **spatie** pauze, **X** snelheid
- Groepen: zet een unittype op **Hold** om bij je torens te verdedigen, of op **Attack** om op te rukken
- Het menu pauzeert het spel

## Op je telefoon (PWA)

Het spel werkt op touch: sleep over het speelveld om te scrollen, en gebruik de tabs Units / Bouwen / Onderzoek. Het is een installeerbare webapp met offline-cache (`manifest.webmanifest`, `sw.js`, `icons/`).

1. Zet de map online (Netlify Drop, Cloudflare Pages of Vercel; alles is statisch, geen build).
2. Open de link op je telefoon: Chrome → menu → *App installeren* / Safari → delen → *Zet op beginscherm*.
3. Na een update: verhoog `VERSION` in `sw.js`, anders blijft de oude versie uit de cache komen.

Een Android-APK kan later via Capacitor (zoals in Closer).

## Balans testen

`sim2.js` speelt alle levels headless met een paar bots en toont het winpercentage:

```
node sim2.js                                   # zonder upgrades
node sim2.js '{"gold":5,"inc":5,"dmg":5}'      # met permanente upgrades
N=20 LV=4 node sim2.js                         # 20 runs, alleen level 5
DBG=1 N=1 LV=0 node sim2.js                    # verloop per 10 s
```
