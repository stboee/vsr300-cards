# Status og forklaringer – 2.0.1

Det tredje kortet i samme pakke som SVG og Kontrollpanel:

```yaml
type: custom:vsr300-explanations-card
```

Oppdater pakken gjennom Markedsplassen eller HACS, last nettlesersiden helt på nytt og legg til
**Systemair Status og forklaringer** fra kortvelgeren. De to andre kortene
beholder eksisterende oppsett. Et komplett eksempel ligger i
[03-Status-og-forklaringer.yaml](examples/03-Status-og-forklaringer.yaml).

## Veksler

Kortet finner tre ulike sensorer på samme SAVE-aggregat:

| Rolle | Hva vises? |
|---|---|
| `recovery_output` | Varmegjenvinner – utgang. Bruk den samme kilden som i Cockpit. |
| `recovery_efficiency` | Varmegjenvinning – virkningsgrad (beregnet), fra Systemair Modbus 2.1.0. |
| `exhaust_temperature` | Beregnet avkasttemperatur, fra samme integrasjon. |

Feltet
viser for eksempel **100 % pådrag** og **74,9 % virkningsgrad**. Trykk for å se
beregningsforhold, beregnet avkasttemperatur og grunnlagsverdier. Trykk på en
rad for å åpne HA-historikken. Cockpit viser fortsatt kun pådraget.

Integrasjonen beregner temperaturvirkningsgrad som
`100 × (tilluft − ute) / (avtrekk − ute)`. Ved differanse avtrekk − ute ≤ 0,5 °C
eller resultat utenfor 0–100 % kan verdien bli ukjent. Avkasttemperaturen
beregnes som `avtrekk + ute − tilluft`, forutsatt like luftmassestrømmer.
Ingen av disse to verdiene er en direkte måling.

Prikken i feltet beskriver beregningsforholdene. Forklaringen viser årsaken:

- **Grønn:** Begge beregningene og temperaturene finnes. Begge estimerte
  luftmengder er positive og tilnærmet like. Ettervarme er rapportert av
  med 0 % pådrag, også i `reheater_active` og `reheater_output_percent` på
  begge sensorene. Dette er ikke en bekreftelse på fysisk balanse.
- **Oransje:** Status, pådrag eller sensorattributter tyder på ettervarme,
  eller estimert ubalanse når grensen. Ettervarme kan gi for høy virkningsgrad
  og for lav beregnet avkasttemperatur. Begge årsaker vises hvis de sammenfaller.
- **Grå:** Utilstrekkelig grunnlag, for eksempel manglende data eller begge
  vifter uten estimert luftmengde. Kjente advarsler har forrang.

## Frikjølingskandidat i 1.7.0

Kandidatvurderingen beregnes nå i kortet. Behold døgnmaks-sensoren.
Kortet finner tider, temperaturer og grenser automatisk. Rapporterte
statuser har prioritet. Manglende gyldig grunnlag vises som ukjent.
Den tidligere `free_cooling_diagnosis`-koblingen ignoreres og kan fjernes.
Se [komplett sensordefinisjon og overgang](FREE-COOLING.md).

## Oppsett

Kontroller **Entitetskoblinger** ved mangler. Under **Valgfri sensor** kan du
angi en lokal døgnmaks. Under **Visning** finner du disse valgene:

- **Vis overskrift:** på som standard for dette kortet. Tittel kan endres.
- **Vis entitets-ID-er i forklaringene:** valgfri kildevisning under verdiene.
- **Grense for markering av estimert ubalanse:** Balanse og Veksler bruker samme grense
  (standard 15 m³/h). Et absolutt avvik på minst grensen markeres. Ved 0 markeres
  alle avvik unntatt lik luftmengde. Sammenligningen bruker hele m³/h.
- Statusfeltene vises i tre kolonner, også på mobil. Teksten kan brytes over
  flere linjer og beholder samme skriftstørrelse.

## Endringer i 1.4.1

Filter-emnet og dets fire kildefelt er tatt ut. Filteralarmer og grafikk beholdes
uendret i Cockpit. Gamle `show_filter`-valg og Filter-koblinger i dette kortet
brukes ikke. Ikke fjern Cockpits filterkoblinger.

Veksler og Cockpit finner samme pådrag automatisk. Null vises som 0 %.
Ukjente verdier erstattes ikke med null.

## Presiseringer i 1.4.0

- Temperaturstyring forklarer regulering etter tilluft, egen romføler og avtrekk.
- Behovsstyringens Sommer/Vinter-status forklares under Auto, med egne
  sesongsettpunkt for relativ luftfuktighet. Den betyr ikke at ettervarmen er på.
- ECO forklarer senking av ettervarmegrensen. Eksemplet 20 °C minus 5 °C er en
  prinsippforklaring, ikke en beregnet faktisk regulatorgrense.

## Historikk – emner og teknisk grunnlag i 1.3.0

De tre nye emnene kan skjules enkeltvis i grafisk editor. Valgfrie eksterne
funksjoner aktiveres bare når de er relevante. Eldre ECO-status og TRIAC-råsignal
vises under Teknisk grunnlag i de respektive forklaringene. Disse bruker egne
valgbare kilder og erstatter ikke de vanlige statusene eller pådragsprosenten.

Fra 2.0.0 finner kortet integrasjonskildene automatisk, også i eldre kort.

## Hva kortet gjør selv

De ni standardfeltene er Balanse, Frikjøling, ECO, Hette, Ettervarme,
Huslast, Auto-styring, Temperatur og Veksler. Temperatur åpner
forklaringen Temperaturstyring. Trykkvakt og Sentralstøvsuger er valgfrie og
skjult som standard. Entitetens tilstedeværelse beviser ikke tilkoblet utstyr. Trykk på et felt for å lese forklaringen og se relevante
verdier. Trykk på det samme feltet igjen for å lukke teksten, eller på et annet
felt for å bytte forklaring. **Lukk** nederst skjuler også forklaringen.
Menyvalget gjelder hvert kort for seg,
beholdes ved vanlige HA-oppdateringer og starter skjult ved ny sideinnlasting.
Valget sender ingen kommando til HA eller aggregatet.

### Klikk på entiteter i forklaringen

Trykk på en rad i tabellen **Relevante verdier** for å åpne den valgte
entitetens vanlige HA-vindu med tilgjengelig historikk. Navn, verdi og eventuell
synlig entitets-ID tilhører samme trykkfelt. Enter og mellomrom fungerer også.
Forklaringen beholdes åpen, og entitetskoblingene i editoren brukes videre.

Dette gjelder integrasjonsentiteter og eventuelle valgte lokale eller målte
kilder. En eksisterende entitet med ukjent/utilgjengelig verdi kan fortsatt
åpnes; en entitet som ikke finnes vises som ukjent uten klikkhandling.
Tømte valgfrie koblinger utelates som før. Historikken avhenger av hva HA har
lagret. Kortet henter ikke egen historikk eller oppretter nye entiteter.

Huslast beregnes i kortet og har ingen egen historikk. Radene i forklaringen
åpner temperaturene, luftmengden og frikjølingsstatusen som ligger til grunn.
Menyfeltene øverst fortsetter å åpne/lukke forklaringer, og **Lukk** nederst
beholdes. Et trykk på en entitetsrad sender bare en mer-info-handling.

Kortet beregner følgende fra de valgte integrasjonsentitetene:

| Visning | Datagrunnlag | Betydning |
|---|---|---|
| Balanse | Estimert tilluftmengde minus estimert avtrekksmengde | Differanse mellom estimater, ikke målt balanse |
| Huslast | `0,335 × tilluft m³/h × (avtrekk °C − tilluft °C)` | Termisk effektestimat i W |

Positiv Huslast merkes **tap** når frikjøling rapporteres inaktiv, og **kjøl**
når den rapporteres aktiv. Negativ verdi merkes **varme**. Ved ukjent
frikjølingsstatus vises positivt effektestimat uten å anta hensikten.
Manglende beregningsgrunnlag vises som ukjent. Elektrisk effekt brukes ikke i
disse beregningene. °F konverteres til °C og l/s til m³/h når slike enheter er
oppgitt. Verdiene i HA er siste tilgjengelige avlesninger, ikke nødvendigvis
ett samtidig Modbus-uttak.

Det opprettes ingen HA-sensorer, historikk eller automasjoner for beregningene.
De finnes som visning i kortet. Ettervarme vises som rapportert prosent og
uavhengig varmestatus, uten wattberegning. Auto-styring viser rapportert
styrekilde, uten å oversette den til Lav/Normal/Høy.

## Valgfrie kilder

| Kilde | Bruk og begrensning |
|---|---|
| Frikjøling – rapportert tilstand | Valgfri native diagnostikk fra integrasjonen, blant annet Dagfase og Temperaturer usikre. |
| Frikjøling – temperaturer pålitelige | Separat rapportert diagnostikk. Ukjent verdi behandles ikke som av. |
| Frikjølingskandidat | Beregnes i kortet fra temperaturer, grenser, tid og døgnmaks. Merkes **Beregnet i kortet**. Ingen kandidat-sensor kreves. |
| Utetemperatur – maks siste 24t | Eksisterende HA-statistikksensor til kandidatvurderingen. Kortet henter ingen historikk. Se [definisjon](FREE-COOLING.md). |
| Frikjøling – start-/sluttime og minutt | Fire number-entiteter fra integrasjonen. Samme automatiske valg som i Innstillinger. Tidsvinduet bruker HA-installasjonens tidssone. |

Rapportert frikjølingsaktivitet har prioritet i statusfeltet. Deretter brukes
kjente native diagnoser, og deretter kortets kandidatvurdering. Denne er en
lokal tolkning, ikke en avlest begrunnelse fra firmware. Mangler nødvendige
kilder, vises kandidatvurderingen som ukjent. Rapportert aktivitet, tillatelse
og eventuell diagnostikk kan fortsatt leses separat i forklaringen.

## Overgang fra det gamle YAML-kortet

1. Legg til det nye kortet og kontroller entitetskoblingene og visningen.
2. Erstatt det gamle Status og forklaringer-kortet når oppsettet er bekreftet.
3. Det nye kortet bruker ikke `input_select.systemair_valgt_forklaring`,
   `sensor.systemair_ventilasjonslast_hus` eller `custom:button-card`.
   Disse kan fortsatt ha andre brukere i HA; kontroller øvrige referanser før
   eventuell opprydding. Pakken sletter eller endrer ingen HA-konfigurasjon.

Fra 1.7.0 kreves ikke den gamle kandidat-sensoren. Følg
[overgangsveiledningen](FREE-COOLING.md) før du fjerner template-blokken selv.
Behold døgnmaks-sensoren og alle øvrige funksjoner som fortsatt brukes.

## English quick guide

**Veksler** shows exchanger output and calculated efficiency. Open the tile
for the estimated exhaust temperature and assessment. All three sensors are
detected on the same SAVE unit.

Green means the reported conditions are favourable, amber indicates reheating
or unequal estimated flows, and grey means insufficient data. Neither estimate
is a direct measurement. Heating can overstate efficiency and understate exhaust
temperature. The card uses the integration's values directly.

The card has nine standard topics. Tap a topic again to close it, or use Close.
Tap a source row for HA history. The local house-load estimate has no separate
history. No input_select, button-card or power meter is needed. The only optional
external input is the 24-hour maximum for [free-cooling candidacy](FREE-COOLING.md).
Electrical power and energy have been retired; this does not change HA sensors.
