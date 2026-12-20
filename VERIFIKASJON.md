# Verifikasjon – 2.0.1 – 2026-12-21

## Redigering i Entitetskoblinger

- Alle 29 lokale tester for automatisk oppsett (6), nedtelling og betjening (10),
  frikjøling (7) og Systemair Modbus 2.1.0 (6) bestod. Syntaks kontrollert med
  `node --check vsr300-cards.js`.
- I Chromium med simulert HA og registermetadata fra 2.0.0-kontrollen ble alle
  96 koblinger funnet med ett delt oppslag. Kontrollert åpning og lukking av
  én rad om gangen i alle fire editorer og visning ved 320, 390 og 680 px.
- I Cockpit ble to manuelle valg lagret i editoren. Tilbakestilling av det ene
  beholdt det andre. Lukk, Esc og lukking av listen forkastet utkastet.
- To like Boost-treff kunne skilles i Kontrollpanel. Betjening av andre
  funksjoner eller andre aggregater ble ikke tilbudt. Statuskortet beholdt
  lokal døgnmaks og balansetoleranse 0 ved endring av en kobling.
- Ingen tjenestekall i editortesten. Versjon 2.0.1 er ikke testet mot en
  kjørende Home Assistant-installasjon eller et fysisk aggregat.

## Historikk – 2.0.0 – 2026-12-20


## Automatisk oppsett

- Kontrollert med registermetadata fra vedlikeholderens HA 2026.12.3 og
  Systemair Modbus 2.1.0. Uttrekket hadde ett aggregat, 148 entiteter,
  99 aktivert og 49 deaktivert. Ingen personlige registerfiler inngår i pakken.
- I simulert frontend ga aggregat, domene og nøkkel 96 entydige koblinger:
  Cockpit 24, Kontrollpanel 18, Status og forklaringer 38, Innstillinger 16.
  Det er 62 forskjellige Systemair-entiteter. Valgfri uteluftfuktighet og
  lokal døgnmaks er ikke med i tallene. Treff sier ingenting om måleverdi.
- 91 koblinger brukte displayregisteret. Fire diagnostikksensorer (fem
  koblinger) ble identifisert ved ett delt kall til `config/entity_registry/get_entries`.
  Editor med manglende felt kan i tillegg lese registerlisten for å vise
  deaktiverte entiteter. Ingen periodiske register- eller historikkoppslag.
- Kjørt `node --check vsr300-cards.js`, `node tests/control-countdown.cjs` (10),
  `node tests/free-cooling.cjs` (7), `node --test tests/save-210.cjs tests/discovery.cjs` (12).
  Alle 29 bestod. Blant annet kontrollert omdøping, tvetydig treff, flere aggregater,
  manglende valgt aggregat, avvist oppslag, forsinkede svar og gamle koblinger.
- Chromium med simulerte HA-tjenester og registerdata: fire kort og editorer,
  valg av aggregat, deaktivert sensor, opprydding av eldre YAML, historikkhandling,
  tidsvalg, frakobling og retur. Kontrollerte forklaringskort ved 320/390/680 px.
  Eksemplene er lest som YAML og kontrollert mot korttypene.

## Gjenstår i Home Assistant

Prøv først å åpne eksisterende Cockpit og redigeringsvinduet uten å lagre.
Kontroller riktig aggregat, antall koblinger og gjenkjennelige verdier.
Utprøving med HAs faktiske skjemakomponenter, installasjon via Markedsplassen,
lagring og betjening i HA gjenstår. Ingen Modbus-test eller endring av HA er utført.

## Historikk – 1.9.0 – 2026-12-20

## Grunnlag

Vedlikeholderens HA 2026.12.3 med Systemair Modbus 2.1.0 viste **100 %**
vekslerpådrag, **74,9 %** beregnet temperaturvirkningsgrad og **8,0 °C** beregnet
avkasttemperatur. På begge beregnede sensorer var `reheater_active` false og
`reheater_output_percent` 0,0. Dette bekrefter entiteter og attributter i en
HA-avlesning, ikke en fysisk virkningsgrad eller målt avkasttemperatur.

## Gjennomført lokalt – 1.9.0

- `node --check vsr300-cards.js` og 23 kontroller med simulerte HA-tilstander:
  `node tests/control-countdown.cjs` (10), `node tests/free-cooling.cjs` (7)
  og `node tests/save-210.cjs` (6).
- Samme pådrag og virkningsgrad som i HA-utdraget, kombinert med simulerte
  temperaturer og luftmengder. Kontrollert uavhengige verdier, fraværende
  koblinger, manglende attributter, ettervarme og ubalanse samtidig, nullgrense
  og stillestående vifter. Lik luftmengde utløser ikke ubalanse ved grense 0.
- Simulerte timevalg: kl. 09:00 og 20:59 avvist uten HA-kall, kl. 21:00, 23:59,
  00:00 og 08:59 godkjent. Også testet endring av bare minutt i ugyldig time.
- Chromium med alle fire YAML-eksemplene, simulert HA og lokale tjenestekall:
  320, 390 og 680 px for forklaringskortet, mørkt og lyst tema, historikkhandling
  med riktig entitets-ID, tastet frikjølingstid og feilmelding ved 340 px.
  Kontrollert stopp og gjenopptak av både vifte- og kanalanimasjon.
- Cockpit krever minst to ulike, eksisterende obligatoriske entiteter og at
  alle slike entiteter er `unavailable`. Det er en vurdering av tilgjengelighet
  i HA, ikke en direkte diagnose av IAM, Modbus eller fysisk viftedrift.

Den nye kortversjonen er ikke testet mot et fysisk aggregat eller i en aktiv
HA-installasjon. Ingen endringer i lokal HA-konfigurasjon eller Modbus-trafikk.

---

# Verifikasjon – 1.8.0 – 2026-11-25

## Gjennomført lokalt – 1.8.0

- Kontrollpanelets eksisterende Ildsted-felt tar både `sensor` og `number`.
  Gamle sensorkoblinger, tømte felt og utilgjengelige tallentiteter fører
  ikke til at varighet skrives. Start med innstilt varighet er fortsatt mulig.
- Den simulerte tallentiteten rapporterer 8 minutter med grensene 1–60 og
  trinn 1, som brukeren leste i HA. Lagre sender bare varighet. Lagre og start
  venter på varighetskallet før den eksisterende Ildsted-kommandoen. Avbryt,
  ugyldig verdi og feilet lagring starter ikke Ildsted.
- Sendt varighet og rapportert varighet vises separat. HA rapporterer modus
  og resttid som før. Cockpits nedtellingsberegning er uendret.
- Ti kontrollgrupper og sju frikjølingsgrupper består med
  `node tests/control-countdown.cjs` og `node tests/free-cooling.cjs`.
  Brukerforløpet er også kontrollert i Chromium ved 360 px med simulerte HA-data.

Vedlikeholderen bekreftet 2026-11-25 at **Lagre** for Ildsted-varighet fungerte
i egen HA med Systemair Modbus 2.0.0. **Lagre og start** er lokalt kontrollert
med simulerte HA-data; praktisk verifikasjon av den sekvensen er ikke rapportert.

## Historisk kontrollgrunnlag – 1.7.1

## Gjennomført lokalt – 1.7.1

Sju nye logikkgrupper, sju eksisterende frikjølingsgrupper og tre
nettlesergrupper består med simulerte HA-data.

- Den opprinnelige Cockpit-nedtellingens funksjonskropp er sammenlignet med
  den delte beregningen, med bare mottakerens navn og innrykk normalisert.
  Resttidsformat, tidsankring, bakgrunnsforløp, null og synkronisering er uendret.
- Alle fem tidsstyrte moduser viser samme resttid som Cockpit. Nye rapporter
  synkroniserer visningen; andre kildeoppdateringer starter ikke klokken på nytt.
  Manglende resttid blir ukjent. Lokal null avslutter ikke rapportert modus.
- Den rapporterte 2 → 1-minuttssekvensen er gjenskapt lokalt: number-entiteten
  beholder 2 mens modusen starter med 60 sekunder. Begge kort og utvidet panel
  viser 1:00 og deretter 0:59; inndata beholder sendt 1 med eget ventemerke.
- Lagre alene starter ingen modus. Varighet sendes før start under samme
  busy-lås. Avbryt, ugyldig verdi, feilet lagring, feilet start etter lagring
  og endret kobling under sending beholder avgrenset og tydelig feilstatus.
- Gjentatt gammelt svar bekrefter ikke en sendt verdi. Ny samsvarende eller
  annen endret HA-verdi overtar. Pluss/minus bruker vist verdi, og retur til
  en gammel rapportert verdi sender faktisk kommandoen mens et ønske venter.
- En lokal sekundtidtaker oppdaterer bare resttidstekst, slik at redigering,
  utkast og fokus bevares. Den ryddes ved frakobling, ukjent resttid, lokal null
  og når modusen ikke lenger er tidsstyrt. Ingen ekstra polling innføres.
- Resttidsfeltets HA-historikk åpner valgt kilde. Manglende ny kobling vises
  eksplisitt. Lyst/mørkt tema ved 320/360/412/900 CSS-piksler passer uten
  horisontal overflyt. Ingen sidefeil eller eksterne forespørsler ble registrert.
- Forklaringskortets/frikjølingens kode og Innstillinger-koden er identiske
  med 1.7.0. Den delte tallrendereren har kun valgfrie overstyringer som brukes
  av Kontrollpanel; Innstillingers rapporterte verdier og utkast er kontrollert
  uten disse overstyringene og beholder tidligere oppførsel.

Gjenta logikkontrollene med `node tests/control-countdown.cjs` og
`node tests/free-cooling.cjs`. Nettleserkontrollen bruker en lokal simulering,
ikke brukerens installerte HA. Det er ikke fastslått hvorfor integrasjonen
rapporterte varighetsinnstillingen sent. Ingen HA-konfigurasjon eller Modbus
endres her. HACS-oppdatering og valg av resttidssensor i Kontrollpanel gjenstår
som brukerkontroll.

## Historisk kontrollgrunnlag – 1.7.0

## Gjennomført lokalt – 1.7.0

Sju logikkgrupper og tre nettlesergrupper består med simulerte HA-data.
Ingen ny praktisk test utføres på brukerens HA eller VSR300.

- Kandidatvurderingen beholder temperaturrekkefølgen fra den vedlagte aktive
  templaten: daggrense, øvre/nedre nattgrense, romgrense, tidsvindu, kandidat.
  Likhet med dag-/nattgrense tillates; likhet med romgrensen blokkerer.
  Numerisk null og negative temperaturer beholdes som gyldige verdier.
- Alle elleve nødvendige temperatur-/tidsverdier kontrolleres som manglende,
  ukjente, utilgjengelige, ikke-numeriske og uten valgt entitet. Resultatet er
  ukjent uten erstatningstemperaturer eller tider. Ugyldige klokkeslett,
  omvendte nattgrenser, ugyldig tidssone og ugyldig statistikkilde er med.
- HA-tidssone, minuttskifte, start/slutt, vindu over midnatt, tomt vindu og
  begge forekomster av høstens gjentatte klokkeslett er kontrollert. °F og
  blandede °C/°F-kilder normaliseres, også ved likhet med terskel.
- Rapportert aktiv, deaktivert, ukjent og kjent native diagnostikk har prioritet.
  Den gamle kandidat-koblingen ignoreres. Lagrede koblinger overstyres ikke;
  fire nye tidskoblinger i et eksisterende kort må velges av brukeren.
- Én lokal tidtaker oppdaterer ved minuttskifte når vurderingen kan beregnes.
  Den stoppes ved frakobling og når slik vurdering ikke brukes. Ingen nye
  historikkforespørsler, tjenestekall, HA-entiteter eller Modbus-klienter innføres.
- Nettleseren viser Kandidat, Venter tid, manglende døgnmaks og rapportert Aktiv.
  Kildene kan åpnes i vanlig HA-mer-info, og valgt forklaring/fokus består.
  Endring av bare HA-tidssonen oppdaterer også vurderingen.
- Lyst/mørkt tema ved 320/360/412/900 CSS-piksler har tre statuskolonner uten
  horisontal overflyt. Ingen sidefeil, eksterne forespørsler eller tjenestekall
  ble registrert i testnettleseren.
- Cockpit, Kontrollpanel og deres felles kode er byte-sammenlignet med 1.6.1,
  med bare pakkeversjonen normalisert. Innstillinger-koden og standardvalgene
  til disse tre kortene er identiske. Nye tidsfelt gjelder forklaringskortet.

Logikkontrollen kan gjentas med `node tests/free-cooling.cjs` fra repositoriet.
Nettleserkontrollen bruker en lokal HA-simulering, ikke en installert HA-frontend.
Vedlikeholderen oppgir HA 2026.11.1. Faktisk HACS-oppdatering, de fire nye
entitetsvalgene og visning i HA gjenstår som brukerkontroll.

Den eksisterende Statistics-definisjonen er lest fra vedlikeholderens
containerutskrift. Attributter og CSV-eksport støtter å beholde den som
døgnmaks-kilde. Dette verifiserer ikke at rullerende HA-maksimum tilsvarer
firmwarens interne dagvilkår, eller at kandidaten beskriver alle interne sperrer.
Rå brukerhistorikk er ikke inkludert i repositoriet.

## Historisk kontrollgrunnlag – 1.6.1

## Gjennomført lokalt – 1.6.1

Tre avgrensede kontrollgrupper består med simulerte HA-data:

- Hele JavaScript-pakken er byte-identisk med 1.6.0 etter fjerning av bare det
  nye CSS-oppsettet, dets to renderreferanser og versjonsstrengene. Alle fire
  standardkoblinger er identiske. Cockpit, Kontrollpanel, beregninger og
  funksjonell kode er uendret.
- Åpne felt i Innstillinger og Status/forklaringer matcher Kontrollpanelets
  fylte blå bakgrunn. Grønn aktivitetsmarkering og forgrunn matcher også.
  Ukjente data og varseltekst bruker samme sterke ravgule fyll; feil er røde.
  Ti representative tekstpar per tema er målt til minst 6,48:1, over målet
  på 4,5:1. Tall beholder sin betydning og ordinære, nøytrale presentasjon.
- Lyst og mørkt tema ved 320/360/412/900 CSS-piksler passer uten horisontal
  overflyt. Tre statuskolonner, 44-pikslers innstillingskontroller, tydelig
  tastaturfokus, historikk og utkast gjennom temaendringer består. Åpning,
  lukking og historikk sendte ingen tjenestekall. Ingen sidefeil eller
  eksterne forespørsler ble registrert i testnettleseren.

Skjermbilder bruker simulerte data og lokale native MDI-symboler. Dette er
lokal presentasjonskontroll, ikke en ny test på brukerens HA eller VSR300.
Ingen HA-konfigurasjon, entiteter, integrasjonskode eller Modbus endres.
Faktisk HACS-oppdatering og visning i HA gjenstår. Tagg, manifest og
releasefilens sjekksum kontrolleres etter publisering.

## Historisk kontrollgrunnlag – 1.6.0

## Gjennomført lokalt – 1.6.0

Tolv kontrollgrupper består med simulerte HA-data. Ingen praktisk test utføres
på brukerens HA eller VSR300. Siste praktiske status/verifikasjonsgrense beholdes.

- Cockpit og dets fellesgrunnlag er byte-identiske med 1.5.0 bortsett fra
  pakkeversjonen. Forklaringskortets kode/layout, Innstillinger-klassen og de
  delte fargetokenene er sammenlignet og uendret. Alle fire standardkoblinger
  er identiske. Den delte number-rendereren har bare valgfrie tekst-/knappespor;
  Innstillinger bruker fortsatt de tidligere standardene og består funksjonssjekkene.
- Fem tidsstyrte modusknapper åpner eget felt direkte. Ingen separat
  Varigheter-knapp eller undermeny. Åpning, nytt trykk og Lukk sender ingenting.
  Lukking bevarer utkast; fokus returneres til riktig modus.
- Lagre sender bare valgt native number-varighet. Lagre og start sender denne
  først og avventer tjenesten før native moduskommando. Timer/døgn/minutter,
  native grenser/trinn, egne koblinger og allerede rapporterte verdier består.
- Avbrutt bekreftelse sender ingenting. Ugyldig verdi/metadata eller manglende
  startmål hindrer sekvensen før lagring. Feilet lagring hindrer start; feilet
  start etter sendt varighet vises eksplisitt uten rollback. Utkast beholdes.
- Busy-låsen varer gjennom begge operasjonene og blokkerer doble innsendinger,
  andre moduskommandoer og lukking. Endret entitetskobling under lagring hindrer
  etterfølgende start. Ingen rapportert verdi/modus erstattes optimistisk.
- Ildsted er kun sensoravlesning med Start/Lukk; ingen skriving til sensoren.
  Start bruker aggregatets eksisterende varighet. Manglende eller ikke redigerbar
  valgfri varighet beholder samme eksplisitte Start. Auto/Manuell er kontrollert.
- Sterkere fylte farger er avgrenset til Kontrollpanel. Åtte representative
  tekstpar i hvert tema er målt: minst 6,03:1. Mobilbredder 320/360/412 og desktop
  900 CSS-piksler passer uten klipping, med 44-pikslers kontroller og synlig
  tastaturfokus. Handlingsknappene brytes til flere linjer når plassen krever det.
- Tidligere temperatur-/ECO-/frikjølingskontroller, delvise tidsfeil, tekniske
  avlesninger, entitetshistorikk, tre forklaringskolonner og temaendringer består.
  Testnettleseren rapporterte ingen sidefeil eller eksterne forespørsler.
- Howard v1.3.0 number-/button-kode er lest: tjenestene avventer registerskriving
  og coordinator-refresh. Dette er kildegrunnlag, ikke en ny fysisk test av
  firmware, Modbus eller lagre/start på aggregatet.

Faktisk HACS-oppdatering og betjening i brukerens HA gjenstår. Manifest, tagg,
releasefil og sjekksum skal kontrolleres etter publisering. Ingen HA-konfigurasjon,
helpers, templates, sensorer, Modbus-polling eller integrasjonskode endres her.

## Historisk kontrollgrunnlag – 1.5.0

## Gjennomført lokalt – 1.5.0

Elleve kontrollgrupper består med simulerte HA-data. Dette er lokal kode- og
UI-verifikasjon, ikke nye målinger eller praktiske tester på vårt VSR300.

- Cockpit, dets fellesgrunnlag og diagram er byte-identiske med 1.4.1 bortsett
  fra pakkeversjonen. Standardkoblingene til alle fire kort er uendret.
- Moduskommandoer, bekreftelser, varighetsvalg, native grenser/trinn, klokkeslett,
  delvise tjenestefeil, doble innsendinger, fokus, utkast og historikk består.
  Rapporterte verdier endres ikke optimistisk etter et tjenestekall.
- Grønt markerer rapportert aktivitet. Blått markerer valg/betjening. Ettervarme
  og vekslerprosent er nøytrale tall; aktiv varme vises separat uten rød alarm.
  Ravgult skiller manglende/ukjente nødvendige kilder; en ikke valgt valgfri
  effektmåler forblir nøytral. Auto-konfigurasjonsfeil og tjenestefeil er røde.
- Toleransen for sammenligning av luftmengdeestimatene beholdes. Overskridelse
  markeres som ulikt estimat, uten å påstå fysisk ubalanse eller gi grønt
  kvalitetsstempel når estimatene er like. Beregningene er uendret.
- HA-tema byttes også når entitetsobjektene er identiske. Fargebyttet krever
  ingen ny rendering og bevarer inndata, fokus og utkast.
- Lyst/mørkt oppsett ved 320/360/412/900 CSS-piksler, tre forklaringskolonner,
  minst 44 CSS-piksler for synlige kontroller og synlig tastaturfokus består.
- Elleve representative fargepar per tema er målt i nettleseren: tekst minst
  5,78:1 og kontrollkanter minst 3,41:1 i testpalettene. Det oppfyller de valgte
  målene på 4,5:1 og 3:1 for disse parene, ikke en full WCAG-sertifisering.
  Egendefinerte HA-temaer kan påvirke kortbakgrunnen og må vurderes separat.
- Alle refererte MDI-ikonnavn finnes i Material Design Icons 7.4.47. Lokale
  forhåndsvisninger bruker denne fonten; HA leverer sine egne ikoner i drift.
- Ingen eksterne forespørsler eller sidefeil i testnettleseren. Ingen tilgang
  til brukerens HA, Modbus, integrasjon, templates, helpers eller aggregat.

Faktisk HACS-oppdatering og visning/betjening i brukerens HA gjenstår.
Manifest og JavaScript kontrolleres også fra den publiserte taggen.

## Historisk kontrollgrunnlag – 1.4.1

## Gjennomført lokalt – 1.4.1

Ti kontrollgrupper består med simulerte HA-data:

- Cockpit/fellesgrunnlag er byte-identisk med 1.4.0 bortsett fra pakkeversjonen.
  Cockpit og Kontrollpanel har uendrede standardkoblinger.
- Fem kompakte varighetsvalg uten editor ved første åpning. Kun valgt felt
  åpnes; gjentatt trykk lukker. Hele panelet lukker og nullstiller valget,
  mens utkast bevares. Navigasjon sender ingen tjenestekall.
- Fire native number-varigheter med grenser/trinn, Bruk, feil, tilgjengelighet,
  dobbeltrykkbeskyttelse, omkobling og tømte felt. Ildsted er kun avlesning.
- Kun Temperatur/ECO og Frikjøling i Innstillinger. System og update-koblingen
  er borte, også med eldre lagrede oppsett. Filter vises ikke i forklaringskortet.
- Veksler og Cockpit viser begge 100 % når samme testentitet er valgt.
  Tom/manglende/utilgjengelig kilde skilles uten fallback; 0 % og historikk
  fungerer. Cockpit viser fortsatt en aktiv filteralarm.
- Tidligere temperatur-/ECO-/frikjølingskontroller, delvis tidsfeil, teknisk
  grunnlag, moduskommandoer, entitetsvalg og ti standardemner videreføres.
- Native editorskjemaer, tre forklaringskolonner, minimum 44 CSS-piksler for
  synlige kontroller og ingen horisontal overflyt ved 320/360/412/900 px i lyst
  og mørkt tema. Første varighetsnivå er under 380 CSS-piksler i testoppsettet.

Dette er lokale kode-/UI-kontroller. Den faktiske koblingen som ga «Pådrag
ukjent» i brukerens HA er ikke lest eller endret. Mest sannsynlig årsak er
manglende/annen entitetskobling, men den må kontrolleres i kortets editor.
Ingen HA-konfigurasjon, Modbus, sensor, helper eller integrasjonskode er endret.
Faktisk installasjon og betjening i HA gjenstår. HACS-manifest og releasefil
skal kontrolleres fra den faktiske taggen etter publisering.

## Historisk kontrollgrunnlag – 1.4.0

Ni kontrollgrupper består med simulerte HA-data. De omfatter:

- Byte-sammenligning av Cockpit/fellesgrunnlag med 1.3.1 bortsett fra versjonen,
  samt uendrede standardkoblinger for Cockpit og Kontrollpanel.
- Tre Innstillinger-temaer, fjernede målinger/filterbetjening og kompatibilitet
  med eldre oppsett. Gamle filterkoblinger kan ikke brukes som skrivemål.
- Åpne/lukke Varigheter uten tjenestekall; fire number-kontroller og Ildsted som
  avlesning. Grenser/trinn kommer fra HA, og bare Bruk sender endrede verdier.
- Korrekte number-payloads, rapportert verdi adskilt fra utkast, beholdt fokus og
  utkast gjennom HA-oppdateringer/lukking, ugyldige verdier, utilgjengelige kilder,
  feilede tjenestekall, dobbeltinnsending, omkobling og tømte felt.
- Eksisterende Auto/Ildsted-moduskommandoer. Modusknapper blokkeres mens et
  varighetskall pågår. Varighetskontroller blokkeres ved pågående moduskommando.
- Videreført frikjøling med klokkeslett, native select, delvis tjenestefeil og
  manglende metadata. Ukjente bryterstatuser gir ingen på/av-handling.
- Forklaringer om regulering, sesong i Auto, ECO og filter. Elleve standardemner,
  valgfrie eksterne funksjoner, teknisk grunnlag og entitetshistorikk videreføres.
- Native editorskjemaer, tre forklaringskolonner og lyst/mørkt oppsett ved
  320/360/412/900 px. Synlige kontroller er minst 44 CSS-piksler. Skjermbilder
  er gjennomgått visuelt og er tydelig merket som simulerte i dokumentasjonen.

Dette er lokal kode-/UI-kontroll og dokumentert funksjonsbeskrivelse (D), ikke
ny fysisk verifikasjon på vårt aggregat (V). Ingen HA-konfigurasjon, lokal
sensor, helper, integrasjonskode eller Modbus-kommunikasjon er endret.
Faktisk HACS-installasjon, native editor og betjening i brukerens HA gjenstår.
Manifest, filnavn, syntaks, eksempler og sjekksummer kontrolleres før publisering,
og manifest/JavaScript kontrolleres fra den faktiske releasetaggen etterpå.

## Installasjonsretting – 1.3.1

- Prosjekteieren rapporterte at installasjon av v1.3.0 ble avvist fordi
  `hacs.json` manglet. Filen manglet i både publisert tag og standardgrenen.
- `hacs.json` ligger nå i roten og angir navn, `content_in_root: true`,
  `filename: vsr300-cards.js` og README-visning. Feltene er kontrollert mot
  [HACS' publiseringsdokumentasjon](https://www.hacs.dev/docs/publish/start/).
- JSON, felttyper, plassering, filnavn, JavaScript-syntaks, pakkeversjon og
  sjekksummer er kontrollert lokalt. Hele JavaScript-filen er byte-identisk
  med 1.3.0 etter normalisering av de to versjonsangivelsene.
- Publiseringskontrollen skal lese manifestet og JavaScript-filen fra den
  faktiske releasetaggen, og sammenligne releasefilens SHA-256 med den lokale
  filen. En fil som bare finnes i `main`, reparerer ikke en gammel tag.
- Faktisk installasjon/oppdatering med HACS må bekreftes i brukerens HA.
  Ingen HA-konfigurasjon eller kommunikasjon med aggregatet endres her.

## Historisk kontrollgrunnlag – 1.3.0, 2026-11-09

- Sju kontrollgrupper består, med konkrete kontroller av fire registrerte
  kort, nye emner, native innstillinger, feiltilfeller, lagrede koblinger og
  mobil-/desktopvisning. Ingen tester utføres mot brukerens HA eller aggregat.
- Cockpit, Kontrollpanel og felleskode er sammenlignet med publisert 1.2.3 og
  er byte-identiske bortsett fra pakkeversjonen. Standardkoblingene er identiske.
- Temperaturstyring, Veksler og Filter fungerer som egne forklaringer. De
  opprinnelige emnene videreføres. Trykkvakt og støvsugermodus er skjult som
  standard; gamle ECO/TRIAC-signaler ligger i utvidbart teknisk grunnlag.
- Eksisterende entitetskart beholdes. Nye kildefelt i gamle lagrede oppsett
  blir ikke automatisk fylt med referanseinstallasjonens navn. Tømte felt
  forblir tomme, ukjente verdier blir ikke null eller av, og nullpådrag vises.
- Nye number-felt bruker HA-grenser og trinn. Plus/minus endrer bare utkast,
  Bruk sender korrekt number.set_value, og rapportert verdi endres først
  med HA-data. Ugyldige verdier/trinn og manglende metadata sender ingen kall.
- Switch-valg bruker eksplisitt turn_on/turn_off. Ukjent status gir ingen
  av/på-handling eller falsk aria-checked=false. Select bruker native alternativer.
- Start/slutt validerer begge felt før sending og sender bare endrede tall.
  Delvis feil er synlig; ingen automatisk tilbakerulling. Ved andre tjenestefeil
  beholdes utkast, og nye innsendinger blokkeres mens et kall pågår.
- Ulagrede valg, fokus og utvidede detaljer beholdes ved HA-oppdateringer.
  Remapping sender til riktig entitet. Native mer-info sender ingen innstilling.
- Integrasjonsversjon leses fra valgt update-entitets attributter. Åpning av
  mer-info foretar ingen programvareinstallasjon. Modusvarigheter er tilgjengelige
  som integrasjonen leverer dem, med Ildsted-varighet som avlesning.
- Alle fire temaer er kontrollert ved 320/360/412/900 px i lyst og mørkt tema,
  med kontrollhøyder på minst 44 CSS-piksler og uten horisontal overflyt i
  kontrolloppsettet. Forklaringskortet har fortsatt tre kolonner. Nye bilder
  er gjennomgått visuelt; de bruker simulerte HA-tilstander og erstatningsikoner.
- Ingen HTTP/WebSocket/Modbus-klient, bakgrunnspolling, nye HA-entiteter eller
  helpers opprettes. Bare eksisterende HA-tjenester forespørres ved betjening.

Kildegrunnlaget er Howard v1.3.0-kode og HA-diagnose 4.8.3 fra 2026-10-21.
Det beviser ikke dagens installerte HA-/integrasjonsversjon eller originale
Lovelace-oppsett. Faktisk editor, betjening og oppdateringsforløp i HA må bekreftes
etter installasjon. Klokkeslett består av to separate HA-entiteter og er ikke en
atomisk endring. Ingen V-verifikasjon på aggregatet er gjennomført i denne runden.

## Historisk kontrollgrunnlag – 1.2.3, 2026-11-03

- 14 kontrollgrupper for Status og forklaringer består, med tidligere
  beregninger, ukjente verdier, lokale kilder, remapping og menyoppførsel.
- Verdiradene i alle åtte emner åpner forventet entitet med én native
  `hass-action` / `more-info` ved trykk på navn eller verdi. Valgfri synlig
  entitets-ID følger samme handling og respekterer endrede koblinger.
- Native HTML-knapper støtter Enter/mellomrom uten doble hendelser. Fokus
  beholdes ved HA-oppdatering. Valgt forklaring forblir åpen etter entitetsklikk.
- Ukjente/utilgjengelige eksisterende entiteter kan åpnes. Manglende entiteter
  vises som ukjent uten knapp; tomme koblinger utelates.
- Alle emner og verdirader er kontrollert ved 320/360/412/900 px i lyst og
  mørkt tema. Radene er minst 44 CSS-piksler høye og har ingen horisontal
  overflyt i kontrolloppsettet. Berøringshendelser åpner riktig kilde.
- Tre menyfelt i bredden, gjentatt trykk for lukking og Lukk nederst består.
  Mobil-/desktopbilder er gjennomgått visuelt.
- SVG, Kontrollpanel, felleskode, entitetskart og opprinnelige forklaringstekster
  er sammenlignet med 1.2.2 og er identiske bortsett fra pakkeversjonen.
- Forklaringskortet sender ingen HA-tjenestekall eller eksterne forespørsler.
  Det lager ingen nye entiteter eller egen historikk for beregnet Huslast.

Prosjekteieren har rapportert at Cockpit-klikkene fra 1.2.2 fungerer i faktisk
HA. De nye forklaringsradene er kontrollert med simulerte HA-tilstander og
registrerte mer-info-hendelser; faktisk visning og dialogåpning bekreftes etter
oppdatering. Dette er ingen ny Modbus- eller aggregatverifikasjon.

## Historisk kontrollgrunnlag – 1.2.2, 2026-11-03

- 30 lokale nettleserkontrollgrupper består: 14 tidligere kontroller, ni for
  Status og forklaringer og sju for nye SVG-handlinger.
- Alle ni verdirader i sideboksene, veksler/frikjøling, ettervarmens status og
  prosent, begge vifter og filtre, modus/resttid og fem alarmrader åpner rett
  konfigurert entitet med én `hass-action` / `more-info` per aktivering.
- Reelle pekertreff i den simulerte nettleseren og berøringshendelser på
  naborader er kontrollert. Ingen feilaktig treff på skjult frikjøling/veksler.
  De ni radfeltene overlapper ikke og er minst 24 CSS-piksler høye i
  kontrolloppsettet ved 320/360/412/900 px vindusbredde. En ekstra smal
  dashboardkolonne kan gi mindre felt fordi SVG-en skaleres med kortbredden.
- Enter/mellomrom, tilgjengelige etiketter, synlig tastaturfokus og bevart fokus
  ved HA-oppdatering er kontrollert. Berøring gir ingen ekstra nettleserramme.
- Byttede entitetsnavn følger oppsettet. Eksisterende utilgjengelige entiteter
  kan åpnes; manglende og tomme koblinger får ingen klikkhandling.
- Sideboksene er høyere, med topp-/bunnjustering, samme viewBox, bredde og
  tekststørrelser. Tekstplass ved store tall og ukjent ettervarme er kontrollert.
  Lyse og mørke mobil-/desktopbilder er gjennomgått visuelt.
- Alle tidligere tegnede luftveier er identiske med 1.2.1. Kontrollpanel og
  Status og forklaringer har identisk kode; felleskode er bare versjonsendret.
- SVG-klikk sender ingen HA-tjenestekall, henter ikke egen historikk og gjør
  ingen eksterne forespørsler. Modbus-eierskap og HA-konfigurasjon er uendret.

Kontrollene bruker simulerte HA-tilstander og registrerer den utsendte
HA-handlingen. De er ikke en test av HAs faktiske dialog, recorder-data eller
Pixel-nettleseren. Dialogåpning og treffopplevelse i faktisk HA må bekreftes
etter oppdatering. Ettervarmeprosent, aktivitet, estimerte luftmengder og lokal
nedtelling har samme datagrunnlag og begrensninger som før.

## Historisk kontrollgrunnlag – 1.2.1, 2026-11-03

- Ni nettleserkontrollgrupper for Status og forklaringer er bestått.
- Et nytt trykk på det åpne statusfeltet lukker teksten. Enter og mellomrom
  virker på samme måte. Bytte til et annet felt og Lukk-knappen nederst virker
  fortsatt, med fokus bevart på statusfeltet etter lukking.
- Alle åtte feltene bruker tre kolonner ved 320/360/412/900 px vindusbredde.
  Teksten beholder skriftstørrelsen og er kontrollert for horisontal overflyt
  i lyse og mørke farger. Nye skjermbilder er kontrollert visuelt.
- SVG-, Kontrollpanel- og felleskode er uendret bortsett fra pakkeversjonen.
  Dette er kontrollert ved sammenligning med det tidligere kontrollgrunnlaget.
- Statusberegninger, entitetskoblinger, ukjente verdier og uavhengige kortvalg
  består de eksisterende kontrollene. Ingen eksterne forespørsler eller
  HA-tjenestekall foretas av forklaringskortet.

Kontrollene er lokale simuleringer; faktisk mobilvisning i brukerens HA må
bekreftes etter oppdatering. SVG-elementer har ikke fått nye klikkhandlinger.

## Historisk kontrollgrunnlag – 1.2.0, 2026-11-03

- 23 lokale kontrollgrupper er bestått: 14 tidligere nettlesergrupper og
  9 grupper for det nye kortet. Lyst/mørkt tema og bredder 360/412/900 px
  er kontrollert. Nye mobil- og desktopbilder er gjennomgått visuelt.
- Baseline for det nye kortet er hele Status og forklaringer-YAML-en som
  prosjekteieren la ved 2026-11-03. Alle åtte emner videreføres.
  Kilde-SHA256: `17b838abdbdc70721dce6bbc5c396f4edc605d1363fbc600369559a15c5cc6e7`.
- Eksisterende SVG-, Kontrollpanel- og felleskode er sammenlignet med 1.1.5 og
  er uendret bortsett fra pakkeversjonen. De 14 tidligere nettlesergruppene består.
- Nye nettleserkontroller dekker statusberegninger, samtlige forklaringer,
  lokalt og uavhengig menyvalg i to kort, lukking, tastatur/fokus, oppdaterte
  HA-verdier og at ny sideinnlasting starter med skjulte forklaringer.
- Manglende/tomme/ukjente verdier blir ikke null eller inaktiv. Reelle nullverdier
  beholdes. Huslast, fortegn, frikjølingstolkning og enhetskonvertering er kontrollert.
- De seks tidligere lokale frikjølingsdiagnosene kan brukes som valgfri kilde.
  Native diagnostikkverdier og rapportert aktivitet holdes atskilt fra disse.
- Entitetsbytte, tomme valgfrie felt, editorskjema, escaping av HA-tekst og
  simulerte mobile bredder er kontrollert. Menyvalg sender ingen HA-tjenestekall.

Kontrollene er lokale simuleringer, ikke installasjon i brukerens HA eller
V-verifikasjon på aggregatet. HAs faktiske editor og visning må bekreftes etter
oppdatering og valg av riktige entiteter.

## Historisk kontrollgrunnlag – 1.1.5, 2026-11-02

- 14 simulerte nettlesergrupper er bestått. Lys mobilvisning og mørk
  desktopvisning er gjennomgått visuelt.
- Toppjustering av Inntak, Avkast og aggregatets ytterramme er kontrollert i
  rendret SVG ved 360, 412 og 900 px. Bunnjusteringen fra 1.1.4 videreføres.
- Boksene og deres tekst flyttes samlet. Høyder, bredder, tekststørrelser,
  linjeavstand, luftveier, entitetskoblinger og betjening beholdes.
- Endringen gjelder bare presentasjon. Ingen installasjon, tjenestekall eller
  Modbus-trafikk foretas mot brukerens miljø.

## Historisk kontrollgrunnlag – 1.1.4, 2026-11-02

- 14 simulerte nettlesergrupper er bestått. Lys mobilvisning og mørk
  desktopvisning er gjennomgått visuelt.
- Bunnjustering er kontrollert i rendret SVG ved 360, 412 og 900 px. Tilluft,
  Avtrekk og aggregatets ytterramme har samme underkant.
- Tilluft-boksen er flyttet opp uten endringer i høyde, tekststørrelser eller
  linjeavstand. Vifteverdier, estimatmerker, mørke komponenter og modusfelt
  videreføres fra 1.1.3.
- Dokumentasjonen beskriver HACS som egendefinert repository med type Dashboard,
  ressurs via `/hacsfiles/`, oppdatering og overgang fra manuell ressurs. Oppsett
  av entiteter i begge kort gjelder fortsatt for begge installasjonsmetoder.
- HACS-fremgangsmåten er kontrollert mot HACS' offisielle dokumentasjon; faktisk
  bruk er rapportert av prosjekteieren, se nedenfor. Agenten installerer eller
  oppdaterer ikke i brukerens HA.

## Historisk kontrollgrunnlag – 1.1.3, 2026-11-02

- 14 simulerte nettlesergrupper er bestått. Lys mobilvisning og mørk
  desktopvisning er gjennomgått visuelt etter siste endring.
- Layoutkontroll i simulerte nettlesere ved 360, 412 og 900 px bredde omfatter
  firesifret rpm, luftmengde opp til modellkapasiteten og ettervarmeverdiene
  0 %, 2 %, 100 % og ukjent. Tekstgrenser og linjeavstand måles i rendret SVG.
- Informasjonsboksene tegnes over kanalendene, slik at kanalene ikke dekker
  tallene i boksene.
- Rpm står i egne linjer i Tilluft- og Avkast-boksene. Temperatur- og
  luftmengdeteksten har beholdt størrelsen; boksene er blitt høyere.
- SVG-ens viewBox er uendret. Hele illustrasjonen skaleres dermed ikke ekstra
  ned for å få plass til endringene. De 28 opprinnelige path-formene beholdes.
- Ettervarmeprosentens skriftstørrelse er økt fra 31 til 56 SVG-enheter.
  Ukjent pådrag vises fortsatt som ukjent, med egen lesbar tekststørrelse.
- Vekslerpådrag står på én linje i en noe bredere vekslerflate. De separate
  FILTER-tekstene er fjernet; filtersymbolene og alarmvisningen beholdes.
- Aggregatets og vekslerens mørke farger er hentet fra 1.1.1. Lys tekst på
  aggregatet beholdes gjennom bytte av HA-tema, mens bakgrunn og modusfelt
  fortsatt følger lyse, mørke og egendefinerte HA-paletter.
- Tidligere kontroller for lokal nedtelling, animasjoner, 32 alarmkombinasjoner,
  entitetsvalg og simulerte betjeningskall er bestått på nytt.

Dette er lokale kontroller med simulerte verdier, ikke en ny verifikasjon på
VSR300-aggregatet. Faktisk lesbarhet i brukerens HA og på Pixel 8 Pro må bekreftes
etter manuell oppdatering. Auto-nivåklassifisering er ikke lagt til.

## Historisk kontrollgrunnlag – 1.1.2, 2026-11-02

- 13 simulerte nettlesergrupper er bestått. Temakontrollen omfatter lyst, mørkt
  og en egendefinert palett, hver med både lyst og mørkt OS-fargevalg.
- SVG-bakgrunn, aggregatpanel, modusfelt og nøytral tekst følger arvede HA-
  variabler. Temabytte er kontrollert uten nye HA-tilstander, SVG-utskifting
  eller sideoppdatering.
- Utvalgte nøytrale tekst/bakgrunn-par og hvit tekst på de fire fargede
  luftportene har minst 4,5:1 beregnet kontrast i testpalettene. Dette er en
  kontroll av konkrete fargepar, ikke en full tilgjengelighetssertifisering.
- Lys desktop- og mobilvisning samt mørk visning er gjennomgått visuelt.
- Tidligere nettleserkontroller for lokal nedtelling, animasjoner, alarmer,
  entitetsvalg og betjening er bestått på nytt.

Kontrollene bruker simulerte HA-verdier og temavariabler. Faktisk temabytte i
brukerens Home Assistant og på Pixel 8 Pro gjenstår å bekrefte.

## Historisk kontrollgrunnlag – 1.1.1, 2026-10-23

- 15 kontroller med styrt klokke dekker sekundvis lokal nedtelling, alder på
  mottatt HA-verdi, tilgjengelige rapporterings-/oppdateringstidsstempler,
  manglende/ugyldige tidsstempler og synkronisering av nye rapporter begge veier.
- Oppdateringer av andre entiteter nullstiller ikke nedtellingen. Forlengelser
  og nye rapporter med samme verdi, men nytt tidsstempel, behandles som nye data.
- Forsinkede klokkeoppdateringer tar igjen faktisk forløpt tid og stopper på
  null. Alle fem tidsstyrte moduser og deres enheter/formater er kontrollert.
- Ukjent/utilgjengelig resttid blir ukjent, uten reserveberegning fra innstilt
  varighet. Manglende valgfri varighet skjuler bare fremdriftsfyllingen.
- Nettleseren bekrefter at tekst og fremdriftslinje endres uten nye HA-verdier.
  SVG-elementet, viftenoden og dens løpende CSS-animasjon beholdes ved klokketikk.
- Intervaller stoppes ved fjerning av kortet, utilgjengelig verdi og ikke-tidsstyrt
  modus. Kortet tar igjen tiden og starter intervallet ved gjeninnsetting.
- Tolv simulerte nettlesergrupper kontrollerer også tidligere funksjoner, blant
  annet animasjonsvalg, 32 alarmkombinasjoner, entitetsvalg, tjenestekall og mobilbredde.

Resttiden mellom rapporteringene er en lokal visningsberegning. Verken timeren
eller nullpunktet endrer aggregatets rapporterte modus eller skriver til Modbus.
Faktisk kontroll i brukerens HA og på Pixel 8 Pro gjenstår.

## Historisk kontrollgrunnlag – 1.1.0, 2026-10-22

Elleve kontrollgrupper er bestått i lokal headless Chromium med simulerte
HA-tilstander. De omfatter følgende endringer og regresjonskontroller:

- Begge overskrifter skjules som standard, også med gamle lagrede titler.
  Egen overskrift vises bare etter uttrykkelig aktivering.
- Den faste teksten under SVG-en er fjernet. Estimatmerket `≈` beholdes.
- «Vekslerpådrag» vises i den opprinnelige vekslerillustrasjonen.
- Animasjoner har standarden **På**, også når et gammelt oppsett mangler feltet.
- Alle seks kombinasjoner av På/Auto/Av og redusert/vanlig bevegelse er kontrollert
  gjennom beregnet CSS. Faktisk endring mellom to animasjonsbilder bekrefter både
  vifte- og luftstrømsbevegelse med På mens redusert bevegelse er forespurt.
- Alle 32 kombinasjoner av A/B/C, filteralarm og filtervarsel gir én linje per
  aktivt signal i avtalt rekkefølge. Samlealarmer tolkes ikke som feilårsaker.
- Ukjent status på en valgt alarm vises nøytralt, mens tom valgfri alarmkobling
  utelates. Gamle lagrede entitetsvalg får ikke nye koblinger automatisk.
- Filterfarger, ukjente verdier, countdown, Ferie over ett døgn og den opprinnelige
  frikjølingsbanen er kontrollert på nytt.
- Alle ti betjeningsvalg gir riktige simulerte HA-tjenestekall. Avbrutt bekreftelse,
  tjenestefeil og utilgjengelige betjeningsentiteter er kontrollert.
- Grafiske editorskjemaer, standardverdier og bevaring av valgte/tomme koblinger
  er kontrollert. Selve HAs fullstendige editor er ikke kjørt.
- Desktop og mobilbredde 412 px, inkludert flere samtidige alarmer, er kontrollert
  for sidefeil og horisontal overflyt. Skjermbilder er gjennomgått visuelt.

Dette er ikke en fysisk Pixel 8 Pro-test eller V-verifikasjon på aggregatet.

## Historisk kontrollgrunnlag – 1.0.0, 2026-10-21

Kontrollene gjelder kortkoden og er ikke V-verifikasjon på VSR300-aggregatet.

- JavaScript-syntaks kontrollert med Node.
- To custom-card-registreringer og native editorskjemaer kontrollert.
- Normalvisning, 0-verdier, manglende/ugyldige verdier og separate varmesignaler.
- Filteralarm, filtervarsel, prioritetsregler og ukjent filterstatus.
- Resttid i sekunder, endret resttid, ukjent resttid og Ferie over ett døgn.
- Alle ti godkjente betjeningsvalg gir forventet HA-tjeneste og entitetsmål i simulering.
- Avbrutt bekreftelse gir ikke tjenestekall; feil fra tjenestekall blir synlig.
- En HA button med `unknown` før første trykk er fortsatt betjenbar.
- Ingen Stopp- eller Filter byttet-knapp.
- Entitetsbytte og tømt valgfri kilde beholdes ved ny innlesing av konfigurasjonen.
- Lokal headless Chromium: desktop og 390 px mobil, uten sidefeil eller horisontal overflyt.
- Visuell gjennomgang av normalvisning, filteralarm og mobilvisning.
- Alle 28 opprinnelige SVG-path-former er bevart. Teksten «utenom veksler» beholdt.
- Eksempel-YAML er gyldig. Lokal kontroll av Forklaringer er dokumentert i den
  separate lokale leveransen; kortet distribueres ikke her.

## Avgrensning

Nettlesertesten brukte simulerte HA-tilstander og en enkel skjemaadapter. Den
bekrefter kortets logikk og editorens konfigurasjonsskjema, men er ikke en full
kjøring av HAs egen grafiske editor. API-støtten for native skjema og entitetsfelt
er kontrollert mot HAs dokumentasjon og frontend-kilde 20260930.4, som HA core
2026.10.2 oppgir som avhengighet.

Det ble ikke foretatt tjenestekall til faktisk HA, Modbus-lesing, Modbus-skriving,
parallell polling eller installasjon i brukerens miljø. En headless testnettleser
ble brukt bare i utviklingsmiljøet og inngår ikke i leveransen.

## Rapportert fra faktisk HA

Prosjekteieren opplyste 2026-11-02 at repositoriet er lagt til i HACS som et
custom repository, og at oppdatering fungerer godt uten manuell endring av
ressurslenken. Dette er brukerens praktiske tilbakemelding fra egen installasjon.


Prosjekteieren opplyste 2026-10-21 at 1.0.0-distribusjonskortene var så vidt testet og
at de innledningsvis fungerer. Det er en første praktisk tilbakemelding, uten
spesifisert dekning av alle kontroller, editorvalg eller signalkombinasjoner.

## Publiseringskontroll og gjenstående arbeid

1.2.0 legger til et tredje, valgfritt status- og forklaringskort. Tidligere
kort, HACS-veiledning og eksisterende entitetskoblinger videreføres. Komplette eksempler, dokumentasjonslenker og
pakkens sjekksummer kontrolleres før publisering. MIT-lisensen beholdes uendret.

Full gjennomgang av HAs grafiske editor, entitetsbytte og modusbetjening
gjenstår. HACS er praktisk rapportert i referanseinstallasjonen; full
installasjons- og oppdateringskontroll i andre oppsett gjenstår. Repositorystruktur og eksempler
kan kontrolleres lokalt, men det erstatter ikke faktisk installasjon i HA.
Ingen praktisk test eller endring i brukerens HA startes av publiseringen.

Native temperatur-, status- og utgangsregistre beholder tidligere dokumentert
V/D/T/?-status. Kilde i integrasjonen er ikke alene bevis på fysisk verifikasjon.
