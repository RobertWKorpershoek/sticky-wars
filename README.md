# Sticky Wars

Een kleine lane-strategy browsergame met stickmen. Koop units, bouw gebouwen, doe onderzoek en vernietig de vijandelijke basis. Met elke gewonnen level verdien je punten voor permanente upgrades.

## Spelen

Open `index.html` in een browser, op de computer, tablet of telefoon. Het spel is in het Engels, deze documentatie in het Nederlands. Er is geen build en er zijn geen dependencies nodig. Voortgang wordt opgeslagen in `localStorage`.

**Op de computer**

- Scrollen: sleep met de muis over het speelveld, gebruik de pijltjes of A/D, of houd de muis aan de rand van het speelveld
- Klik op de minimap (linksboven in het speelveld) om ernaartoe te springen
- Alle knoppen staan onder het speelveld. Het speelveld schaalt mee met het venster, ook in de hoogte, zodat de knoppen in beeld blijven
- Sneltoetsen: **1-7** units kopen, **Q** Pijlenregen, **spatie** pauze, **X** snelheid

**Op de telefoon en tablet**

- Veeg horizontaal over het speelveld om te scrollen (met wat naloop). Verticaal vegen scrollt gewoon de pagina; inzoomen op het speelveld kan niet, zodat je niet per ongeluk zoomt
- Tik op de minimap om te springen
- Op de telefoon staan de knoppen in tabbladen: **Units**, **Groepen**, **Bouwen** en **Onderzoek**; op een tablet staan ze onder elkaar. Alle knoppen zijn minstens 44 px hoog
- Bovenaan: 🏹 is de Pijlenregen (met aftelling), ⏸ pauze, **x1/x2** de snelheid, de luidspreker het geluid aan/uit en ☰ het menu
- Liggend is het speelveld op de telefoon groter: de knoppen staan dan rechts

**Algemeen**

- Groepen: zet een unittype (of **Alle units**) op **Hold** om bij je torens te verdedigen, of op **Attack** om op te rukken
- **Pijlenregen** (🏹, toets Q): 32 schade aan alle vijanden die in beeld zijn (meer met de upgrade Sterkere units). Daarna 45 s wachten; de eerste keer kan na 15 s
- **Pauze** (⏸, spatie) zet het spel stil, met knoppen om verder te gaan of het level opnieuw te beginnen; het menu pauzeert het spel ook
- Linksonder in het speelveld: de klok en de twee sterdoelen van het level. Goud is nog haalbaar, grijs is deze poging voorbij. Op x2 loopt de klok ook twee keer zo snel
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
| Mage | 200 | onderzoek | magische bol met schade in een gebied |
| **Monnik** (nieuw) | 120 | onderzoek | geneest de meest gewonde eigen unit in de buurt (12 HP per 1,2 s); blijft achter de frontlinie |
| **Schilddrager** (nieuw) | 100 | onderzoek | vangt klappen op en houdt pijlen tegen (Archers doen 40% schade, torens en Pijlenregen 70%) |
| **Ruiter** (nieuw) | 150 | onderzoek | snel; breekt door de voorste rij naar Archers, Mages, Monniken en Katapulten binnen 170 px (niet op Hold) |

**Nieuwe units per level**: je begint met alleen de Swordsman. Elk volgend level brengt er één bij: Archer (2), Schilddrager (3), Spearman (4), Mage (5), Ruiter (6) en Monnik (7). De eerste keer zie je een kaart met een klein echt gevecht en één zin. In dat level is de unit meteen te koop, daarna ontgrendel je hem met onderzoek. Units die je nog niet kent, zie je niet.

**Counters** (voor wie aan het spel werkt; het spel zelf legt ze bewust niet uit):

| Unit | Sterk tegen | Schade |
|---|---|---|
| Spearman | Ruiter | x2 |
| Ruiter | Archer, Monnik / Mage, Katapult | x2 / x3 |
| Archer | Spearman | x1,5 |
| Mage | Schilddrager; tegen Ruiters maar x0,5 | x1,6 |

De speler ontdekt dit via de introductiekaarten (`MEET`), een rode vonk bij een rake klap, een tikje op het schild als een pijl afketst, en na een nederlaag een hint (`HINT`). Vanaf level 2 bestaat elke golf voor minstens 60% uit één soort; vanaf level 3 staat onderin welk figuur eraan komt (*Op komst*). De getallen staan in `VS`.

**Nieuwe vijanden**

- **Reus** (vanaf level 7): traag en taai, slaat hard en raakt ook units vlak naast zijn doel. Basis 400 HP; zoals bij alle vijanden komt daar per level en per golf HP bij. Levert veel goud op
- **Katapult** (vanaf level 8): negeert je units, rijdt tot je basis binnen 500 px ligt en beschiet die vanaf daar, net buiten het bereik van je torens (2,5x schade tegen de basis). Val hem aan, of bouw minstens 3 torens en onderzoek **Torens +40% bereik**: dan raken je 3e en 4e toren hem (de eerste twee niet)

**Levels**

Elk level na het eerste heeft een eigen twist, zodat niet steeds dezelfde aanpak (markets, barracks, torens, verdedigen, dan met een groot leger aanvallen) werkt. De twist staat in het menu en verschijnt bij de start; een aftelklok staat rechtsboven in het speelveld.

| Level | Naam | Twist | Vijand-basis | Startgeld | Vijandtorens | Punten (alle sterren) | Nieuwe vijand |
|---|---|---|---|---|---|---|---|
| 1 | Eerste schermutseling | geen (met tips) | 800 | 100 | 1 | 3 | |
| 2 | Overval | na 3:00 komt het hoofdleger (28 units, 2,4x HP): breek de basis voor die tijd | 1100 | 150 | 1 | 3 | Archer |
| 3 | Belegering | de eerste 90 s elke 7 s 4 vijanden: eerst verdedigen, dan bouwen | 1400 | 300 | 1 | 3 | Schilddrager |
| 4 | Plunderaars | geen passief inkomen en geen Markets; kill-geld is 130% van de bounty | 1800 | 500 | 1 | 3 | Spearman |
| 5 | Volhouden | de vijandelijke basis valt niet: overleef 6:00 tegen snel groeiende golven | – | 250 | 1 | 3 | Mage |
| 6 | Vesting | 4 vijandtorens (1,2x schade), weinig golven (elke 28 s): rustig opbouwen, dan doorbreken | 3500 | 250 | 4 | 3 | Ruiter |
| 7 | Wapenwedloop | half inkomen, 2,5x Knowledge, onderzoek half zo duur | 3800 | 250 | 1 | 3 | Reus |
| 8 | Tegenaanval | elke treffer op de vijandelijke basis stuurt een extra golf van 1,8x de grootte (hooguit elke 12 s) | 4400 | 300 | 2 | 3 | Katapult |
| 9 | Eindstrijd | 45 s belegering, daarna de Reuzenkoning (3000 HP): hij komt zodra de basis onder 40% zakt, of na 7:00 | 5200 | 400 | 2 | 3 | Reuzenkoning |
| 10 | Nacht | je ziet niet verder dan je eigen linie; drie slapende kampen van 9 units op een steeds andere plek | 4800 | 400 | 2 | 3 | |
| 11 | Twee kronen | de Reuzenkoning komt onder 60% of na 5:30, zijn broer onder 30% of 75 s later | 7000 | 500 | 3 | 3 | |
| 12 | De rivaal (proef) | geen golven: de vijand speelt zelf, met eigen goud, gebouwen en een leger dat hij opspaart | 4500 | 400 | 1, later 4 | 3 | |

**Reuzenkoning** (level 9): een eindbaas met 3000 HP (keer de HP-factor van het level). Hij komt zodra de basis onder 40% zakt, of na 7:00. Zijn truc is de klap: hij heft zijn knots en een rode vlek laat zien waar die neerkomt (2,4 s, sneller onder de helft van zijn HP). Units op Hold rennen eruit; met de knop *Terug!* (toets R) doe je dat met je hele leger tegelijk. Raakt hij niemand, dan zit zijn knots 5 seconden vast en krijgt hij dubbele schade. Een introductiekaart laat dat zien zonder het uit te leggen. Getallen in `SLAM`.

**Slapende kampen** (level 10): een kamp wordt wakker als een unit van jou binnen 130 px komt, of als het geraakt wordt. Wie één unit vooruit stuurt, lokt een kamp naar zijn torens; wie met een klein leger oprukt, maakt ze achter elkaar wakker. Getallen in `camps` en `WAKE`.

**Twee koningen** (level 11): ze kunnen samen op het veld staan, maar er is altijd maar één knots tegelijk in de lucht.

**De rivaal** (level 12, `rival.js`): hij krijgt inkomen en goud per kill, betaalt dezelfde prijzen als jij en bouwt Markets, Barracks, Archery Ranges en torens. Zijn units wachten thuis tot hij denkt te winnen of zijn geduld op is; loopt een aanval slecht, dan keert hij om. Hij kiest meestal units die van jouw leger winnen. Zijn gebouwen kun je slopen, en dan zakt zijn inkomen. Hij sloopt ook die van jou. Alleen in dit level groeit een kamp naar buiten, plek voor plek: nieuwe torens komen aan de rand (`slotX`) en torens gaan niet stuk. Een leger op Hold staat net buiten die rand (`line`). Een gesloopt gebouw herbouwen kost de helft. Bij een aanval laat hij een wacht thuis (`guard`), en hij komt terug als jij bij zijn kamp staat. Voor hij bouwt, kijkt hij hoe groot jouw leger is (`watch`), dus een vroege stormloop werkt niet meer. Staat jouw leger dicht op elkaar, dan gebruikt hij zijn eigen Pijlenregen (`rain`), met één seconde waarschuwing. Hoe slim en rijk hij is, staat in `rival` bij het level: `inc` (inkomen), `hpm` (HP), `eye` (kans op een goede keuze) en `nerve` (lager is brutaler).

**Rivalen** (vanaf level 3 gewonnen, `duels.js`): een eigen rij duels naast de levels. Elke rivaal heeft één unit die jij nog niet hebt; win je, dan is die van jou in het volgende duel. Je begint met alleen de Swordsman. Iedereen speelt op Normal met dezelfde upgrades (`DCAMP`), en de sterren geven geen upgradepunten.

| | Rivaal | Zijn unit | Karakter | Tweede ster | Derde ster |
|---|---|---|---|---|---|
| 1 | The Hothead | Archer | valt vroeg en vaak aan | binnen 3:00 | basis boven 70% |
| 2 | The Worrier | Schilddrager | veel torens, komt laat | binnen 3:00 | verlies hoogstens 30 units |
| 3 | The Miser | Spearman | veel Markets, weinig leger | binnen 3:45 | zonder Archer Tower |
| 4 | The Pest | Ruiter | stuurt Ruiters op strooptocht naar je gebouwen | binnen 4:00 | geen gebouw kwijt |
| 5 | The Professor | Mage | spaart voor één grote aanval | binnen 4:30 | verlies hoogstens 45 units |
| 6 | The Abbot | Monnik | geduldig, geneest zijn leger | binnen 5:00 | basis boven 70% |
| 7 | The Champion | alles (geen beloning) | alles tegelijk, met Pijlenregen | binnen 7:00 | zonder Archer Tower |

Bij `rival` kan een rivaal ook `raid` hebben (om de zoveel seconden gaan zijn Ruiters alleen op pad; na één gesloopt gebouw keren ze om), `monks` (één Monnik per zoveel man) en `fan` (zijn lievelingsunit, met de kans dat hij die koopt).

In een duel schieten beide kastelen op wie dichtbij komt (`KEEP`), en een gesloopt gebouw levert meteen de helft van zijn prijs op. Zo is een potje na een tegenslag niet meteen beslist.

**Sterren**: elk level heeft drie sterren. De eerste is voor winnen, de andere twee zijn doelen die een ander plan vragen (`goals` per level, soorten in `GOAL`). Ze hoeven niet in één potje.

| Level | Tweede ster | Derde ster |
|---|---|---|
| 1 | binnen 3:15 | zonder Archer Tower |
| 2 | binnen 2:30 | verlies hoogstens 10 units |
| 3 | binnen 4:00 | hoogstens 2 Archer Towers |
| 4 | binnen 4:10 | zonder Archer Tower |
| 5 | basis boven 80% | hoogstens 2 Archer Towers |
| 6 | binnen 5:00 | breek de basis binnen 0:15 na je eerste klap |
| 7 | binnen 3:45 | koop geen Swordsman |
| 8 | binnen 4:45 | lok hoogstens 3 extra golven uit |
| 9 | binnen 5:45 | laat de Reuzenkoning 2 keer misslaan |
| 10 | binnen 3:45 | verlies hoogstens 50 units |
| 11 | binnen 5:30 | laat de Reuzenkoningen samen 4 keer misslaan |
| 12 | binnen 4:00 | zonder Archer Tower |

Elke ster is één upgradepunt, dus alle levels samen zijn 36 punten. Saves van voor 28-12-2026 krijgen één punt per ster en kiezen hun upgrades opnieuw; levels, sterren en records blijven.

**Moeilijkheid** (Normal, Hard, Extreme): een potje houdt de moeilijkheid waarmee het begon (`G.diff`). Wisselen in het menu geldt voor het volgende potje.

**Hold is een opstelling**: vechters vooraan, Ruiters ernaast, Archers en Mages erachter en Monniken achteraan. Komt een vijand binnen 190 px van de linie, dan valt iedereen aan en blijven de schutters achter de voorste vechter. Is het veld leeg, dan gaat iedereen terug naar zijn plek. De plekken staan in `RANK_X`.

**Golven**: de soorten komen uit een geschudde zak. De volgorde is elk potje anders, maar elke soort komt één keer per ronde en de eerste twee golven zijn licht. Een potje verlies je dus niet door een reeks zware golven.

**Nederlaag**: het scherm noemt de belangrijkste oorzaak (belegering, hoofdleger, Katapulten, te weinig torens, ongebruikt goud ...) en geeft één tip die bij dat level past. Heeft de vijandelijke basis nog 30% of minder, dan zie je dat je dichtbij was. De regels staan in `lossWhy()` in `game.js`.

**Eerste stappen**: zolang je level 1 nog niet hebt gewonnen, verschijnen in level 1 tips één voor één, op het moment dat ze nuttig zijn: een Market kopen, units kopen, Hold en Attack, torens, onderzoek, de Pijlenregen en aanvallen.

**Eindeloos** (na level 9): de vijandelijke basis valt niet; je overleeft zoveel mogelijk golven. De golven worden steeds groter, met Reuzen en Katapulten, en de 4 vijandtorens slaan elke golf 15% harder, zodat kamperen bij de vijandelijke basis niet blijft werken. Je record (hoogste golf) staat in het menu en wordt bij elke nieuwe golf bewaard, dus ook als je tussendoor stopt. In de simulator haalt `tech` met alle upgrades golf 25 tot 55 (6 tot 15 minuten).

**Dagelijkse uitdaging** (vanaf level 3 gewonnen, `daily.js`): elke dag één vreemde regel uit twaalf. De datum op je toestel bepaalt de regel, de vijanden en de golven, dus iedereen speelt hetzelfde zonder server. Iedereen speelt met dezelfde kleine upgrades (`DCAMP`) op Normal. Je kunt de dag op twee manieren spelen: **Rush** (breek de basis, sterren op tijd) en **Survive** (de basis valt niet, de golven blijven groeien, sterren op de golf die je haalt; een goed potje duurt 6 tot 11 minuten). Een gewonnen Rush of één ster in Survive telt voor de reeks. Geen van beide geeft upgradepunten. Verander je de volgorde of inhoud van `RULES`, dan verandert ook de uitdaging van vandaag.

**Markets**: elke Market is 45% duurder dan de vorige (180, 261, 378, 549, 796, 1154 ...), in plaats van +30%. Daarvoor was zoveel mogelijk Markets kopen de sterkste aanpak: met volle upgrades verdiende een Market zich in ongeveer 12 seconden terug, en in de simulator won een bot die 10-12 Markets bouwde level 8 en 9 op Normaal altijd in ~3,5 minuut (en level 9 zelfs op Extreem). Nu verdienen de eerste 3-4 zich snel terug en is elke volgende een afweging tegen nu een leger; diezelfde bot wint level 8 en 9 nog in ~60%.

**Smid** (tabblad Bouwen): als je leger aan de limiet zit, kun je goud omzetten in kwaliteit. Wapens (+10% schade) en harnas (+10% HP, ook voor units die al op het veld staan) voor je units in dit level; elke aankoop is 80% duurder dan de vorige (150, 270, 486 ...). Begint elk level opnieuw bij 0. Zo zit je niet klem met een berg goud als je te lang verdedigd hebt; aanvallen voor de golven te groot worden blijft nodig.

**Legerlimiet en productiegebouwen**: je hebt maximaal 50 units tegelijk op het veld (rechtsboven: ⚔ 23/50). Zit je aan de limiet, dan kun je geen units kopen en pauzeren Barracks en Archery Range. Elke extra Barracks of Range is 60% duurder dan de vorige (220, 352, 563, 901 ...), in plaats van +30%. Daarvoor was massaal Barracks bouwen de snelste weg door elk level, ook het laatste: in de simulator won een bot die dat deed level 9 in 3 minuten, de slimme bot in bijna 6. Nu wint die aanpak alleen nog de levels waar hij bij past (Overval, Plunderaars).

**Vijandtorens**: voor de vijandelijke basis staan 1 of 2 torens (bereik 220, schade 9 plus 5% per level). Zo kun je de basis niet meer in de eerste minuut onder de voet lopen met een berg Swordsmen van je startgeld.

**Economie**: passief inkomen is 7 goud/s plus 3 per Market. Geld per kill is 70% van de bountywaarde van de vijand, zodat wie het eerste gevecht wint minder snel alles wint.

Komt er voor het eerst een Reus of Katapult aan, dan verschijnt een melding in het speelveld.

**Onderzoek**: naast het bestaande onderzoek is er een tweede rang die pas verschijnt als de eerste klaar is: Militair II (+20% schade, 110 K, na Militair), Economie II (+20% inkomen, 100 K, na Economie) en Pantser (+20% HP, ook voor units die al op het veld staan, 90 K, na Militair). Zo heeft Knowledge ook laat in een level nog nut.

**Permanente upgrades**: 8 upgrades van 6 rangen. Een rang kost 1, 1, 2, 2, 3 en 3 punten (12 per upgrade). Met 36 punten kun je dus niet alles kopen: kiezen hoort erbij. Een rang die meer kost, doet ook meer: rang 1 tot 6 zijn samen 1, 2, 3,5, 5, 7 en 9 keer de eerste rang waard (`WORTH`). **Alle punten terug** geeft precies terug wat je betaald hebt.

Je koopt ze in het **legerkamp** (via het menu of het scherm na een level). Elke upgrade is daar een plek die met elke rang zichtbaar groeit: een schatkist, marktkraam, boekenhoek, wervingstent, bouwplaats, smederij, premiebord en harnasmaker.

| Upgrade | Eerste rang |
|---|---|
| Meer startgeld | +80 goud |
| Passief inkomen | +25% |
| Knowledge-productie | +30% |
| Goedkopere units | -7% |
| Goedkopere gebouwen | -8% |
| Sterkere units | +18% schade (ook torens en Pijlenregen) |
| Geld per kill | +20% |
| Taaiere units | +18% HP |

**Opslag**

- `stickywars`: punten, gehaalde levels, sterren per level (`goals`), uitbetaalde punten (`paid`), je record in Eindeloos (`endless`), upgrades, je beste tijd per level en het saveformaat `v`. Saves van vorige versies blijven werken: ontbrekende velden krijgen een standaardwaarde, onbekende velden blijven bewaard, en een kapotte save begint gewoon opnieuw. Oude sterren worden omgezet: je houdt de punten, de nieuwe doelen staan open. Een save zonder `v:2` (van voor de oplopende rangkosten) krijgt eenmalig al zijn uitgegeven punten terug en de upgrades worden leeggemaakt, zodat je opnieuw kiest tegen de nieuwe prijzen
- `stickywars`, veld `duel`: verslagen rivalen, sterren en beste tijden, los van de levels
- `stickywars-geluid`: `1` = geluid aan, `0` = uit. Staat los van de voortgang, dus **Reset** verandert het geluid niet

## Bestanden

- `index.html`: opmaak in papier-en-inkt-stijl, ook voor telefoon (tabbladen, liggende indeling)
- `game.js`: data (units, levels, onderzoek, upgrades), spelregels, opslag en knoppen
- `achieve.js`: achievements (vijf verborgen). Ze geven geen punten; `save.ach` bewaart wat je hebt
- `challenge.js`: uitdaging van een vriend. Alles zit in de link (`#s1-23`: Survive, dag 1, golf 23); `save.ch` bewaart hem tot je zover bent
- `coach.js`: aanwijzingen in het eerste potje (één keer, alleen tot level 1 gewonnen is)
- `daily.js`: de dagelijkse uitdaging en de deelknop
- `camp.js`: het legerkamp, waar je de permanente upgrades koopt
- `rival.js`: de tegenstander van level 12, die zelf koopt, bouwt en aanvalt
- `duels.js`: de rivalen: wie ze zijn, het scherm en de beloning
- `view.js`: tekenen op het canvas (scherp op high-DPI-schermen), camera, muis/touch/toetsen en de game loop
- `sound.js`: geluidseffecten met WebAudio
- `sim2.js`, `simlib.js`: balanssimulator
- `.claude/skills/verify/`: controles die Claude (of jij) na elke wijziging draait, zie `SKILL.md` daar
- `docs/DESIGN.md`: uitgangspunten van het spel; `docs/VERBETERLOG.md`: ideeën en wat er al geprobeerd is
- `sw.js`, `manifest.webmanifest`, `icons/`: installeerbare app met offline-cache
- `fonts/`: Space Grotesk en Inter (SIL Open Font License, zie de licentiebestanden), zelf gehost zodat ze offline werken

## Balans testen

`sim2.js` speelt alle levels zonder browser (Eindeloos niet: die loopt door tot je verliest) met vier bots en toont per level het winpercentage en de gemiddelde tijd van de winsten. De runs worden over alle processorkernen verdeeld.

- `idle` doet niets
- `simple` bouwt markets en torens en koopt alleen Swordsmen en Archers
- `tech` bouwt ook een library en barracks/range, doet onderzoek (ook Monnik, torenbereik en de tweede rang; torenbereik vroeg in levels met Katapulten), houdt ongeveer 1 Monnik per 6 units en valt een Katapult aan die bij je basis komt. Dit is de vaste aanpak die in elk level hetzelfde doet
- `eco` bouwt zoveel mogelijk Markets (zolang er een zich binnen 45 s terugverdient), daarna een leger, en valt met een grote groep aan
- `spam` bouwt 2 Markets en daarna zoveel mogelijk Barracks en Archery Ranges, en valt met een groot leger aan: de aanpak die vóór de legerlimiet elk level won. Hij mag `smart` niet verslaan
- `tech`, `smart`, `eco` en `spam` kopen bij de Smid zodra hun leger bijna aan de limiet zit
- `smart` is `tech`, maar leest de twist van het level: bij een aftelklok aanvallen vóór het hoofdleger komt, bij een belegering eerst torens en units, zonder inkomen eerst Barracks en Archery Range, bij Volhouden altijd Hold, bij de Vesting eerst veel markets en dan pas met een groot leger, bij Tegenaanval en de Reuzenkoning pas aanvallen met een groot leger, en hij koopt wat werkt tegen de vijanden op het veld en de aangekondigde golf

Upgrades geef je mee als JSON, of als profiel:

- `prof`: per level de upgrades die je hebt na het winnen van alle eerdere levels met 3 sterren (level 1: 0 punten, level 5: 12, level 9: 24, level 12: 33), rond verdeeld over de upgrades
- `half`: hetzelfde met de helft van die punten (ongeveer: alle eerdere levels met 1 of 2 sterren)

De bots spelen niet voor de doelen. Een mens haalt level 1-4 zonder upgrades; daarna zijn sterren nodig.

```
node sim2.js                                   # zonder upgrades
node sim2.js '{"gold":5,"inc":5,"dmg":5}'      # met permanente upgrades
node sim2.js prof                              # met de upgrades die je bij dat level ongeveer hebt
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

Doel van de balans:

- `idle` verliest alles
- `smart` (de aanpak die bij de twist past) wint met de verwachte upgrades (`prof`) de eerste levels meestal en de laatste levels (7-9) in 25-60% van de gevallen: uitdagend, want een goede speler doet het beter dan de bot
- `tech` (steeds dezelfde aanpak) heeft het op de levels met een twist die een andere aanpak vraagt duidelijk zwaarder (Overval, Belegering, Plunderaars, Volhouden) of wint trager en dus met minder sterren (Vesting)
- met de helft van de punten (`half`) zijn de latere levels zwaar, zonder upgrades zijn ze niet te winnen

Resultaat op Normaal met `prof` (N=16; winpercentage en gemiddelde tijd van de winsten). De levels zijn bewust zwaar: een goede menselijke speler speelt beter dan deze bots.

```
smart  L1 100% 3.4m | L2 75% 2.6m | L3 100% 4.1m | L4 94% 4.5m | L5 88% 6.0m | L6 100% 5.1m | L7 88% 4.0m | L8 88% 5.3m | L9 81% 5.9m
tech   L1 100% 3.4m | L2 100% 5.2m | L3 19% 4.1m | L4 0%  | L5 13% 6.0m | L6 13% 6.7m | L7 31% 4.2m | L8 44% 6.2m | L9 69% 6.1m
```

Op Extreem wint geen enkele bot meer dan af en toe een level (de bots spelen zwakker dan een mens; Extreem is wel uit te spelen).

Zonder upgrades wint geen enkele bot meer dan level 1 en 2.

`idle` verliest alles. Door de counters wint `smart` vanaf level 3 duidelijk vaker dan `tech`, die altijd hetzelfde leger koopt. In de Eindstrijd scheelt vooral het ontwijken van de klap: `smart` doet dat, `tech` niet.

Met N=20 schommelen de percentages ongeveer 10 punten. Gebruik voor een besluit over één level liever N=100 (`$env:N=100; $env:LV=8`).

## Testen in de browser

Snel alles controleren: `node .claude/skills/verify/check.js` (de basis hieronder, op drie schermen, plus offline starten). De balans vergelijken met `master`: `node .claude/skills/verify/balance.js`.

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
