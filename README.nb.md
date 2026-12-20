# VSR300 Cards 2.0.1

Fire dashboardkort for Home Assistant og [Systemair Modbus 2.1.0](https://github.com/Howard0000/home-assistant-systemair-modbus/releases/tag/v2.1.0).
Med ett SAVE-aggregat velger du bare kort i kortvelgeren. Har du flere, velger du aggregat i hvert kort.

[English](README.md) · [Oppgradering fra 1.x](#oppgradering-fra-1x)

## Installer via Markedsplassen (Home Assistant 2026.11 eller nyere)

1. Åpne **Innstillinger → Markedsplassen → Legg til fra lenke**.
2. Legg til **`https://github.com/stboee/vsr300-cards`** som type **Dashbord**, og installer VSR300 Cards. Koble til GitHub hvis Markedsplassen ber om det.
3. Last nettleseren helt på nytt og legg til kortene fra kortvelgeren.

Markedsplassen registrerer dashboardressursen automatisk når den styres i HA.
Pakker som allerede er installert via HACS, følger med ved migrering til Markedsplassen og trenger ikke legges til på nytt.

## Installer med HACS – for eldre Home Assistant

1. Åpne trepunktsmenyen i HACS og velg **Egendefinerte repositorier / Custom repositories**.
2. Legg til **`https://github.com/stboee/vsr300-cards`**, velg type **Dashboard** (Plugin/Lovelace i eldre HACS-versjoner), og legg til repositoriet.
3. Åpne VSR300 Cards i HACS og last ned nyeste release.
4. Last nettlesersiden helt på nytt og legg til **Systemair SVG**, **Systemair Kontrollpanel** og eventuelt **Systemair Status og forklaringer** og **Systemair Innstillinger** fra kortvelgeren.

HACS registrerer dashboardressursen automatisk. Du trenger ikke legge den til
manuelt ved denne installasjonsmetoden.

Ved overgang fra manuell installasjon fjerner du den gamle ressursen
`/local/vsr300/vsr300-cards.js?...`, slik at kortene bare lastes én gang gjennom
HACS. Behold eksisterende kortoppsett.

## Manuell installasjon

1. Last ned [vsr300-cards.js](vsr300-cards.js) med GitHubs **Download raw file**-knapp.
2. Kopier filen til `/config/www/vsr300/vsr300-cards.js` i Home Assistant. Opprett mappen `vsr300` ved behov.
3. Legg til en dashboardressurs med URL **`/local/vsr300/vsr300-cards.js?v=2.0.1`** og type **JavaScript-modul**.
4. Last nettlesersiden helt på nytt. Rediger dashboardet og legg til kortene du ønsker fra kortvelgeren.

## Oppsett

For ett aggregat holder det med én linje i YAML, for eksempel:

```yaml
type: custom:vsr300-svg-card
```

| Kort | Eksempel | Valgfri lokal sensor |
|---|---|---|
| Systemair SVG (Cockpit) | [YAML](examples/01-SVG.yaml) | Utendørs luftfuktighet |
| Systemair Kontrollpanel | [YAML](examples/02-Kontrollpanel.yaml) | Ingen |
| Systemair Status og forklaringer | [YAML](examples/03-Status-og-forklaringer.yaml) | [Utetemperatur maks siste 24 timer](FREE-COOLING.md) |
| Systemair Innstillinger | [YAML](examples/04-Innstillinger.yaml) | Ingen |

Editoren viser aggregat og antall koblinger. Se **Entitetskoblinger** for manglende,
deaktiverte eller tvetydige treff. En kobling bekrefter ikke at verdien er tilgjengelig.
Enkelte diagnostikksensorer er deaktivert som standard i integrasjonen.
Aktiver eventuelt ønsket sensor i HA under **Innstillinger → Enheter og tjenester → Entiteter**.
Uten resttidssensoren vises «Resttid ukjent» i tidsstyrte moduser.

**Valgfri sensor** er for lokale målinger. Døgnmaks trengs bare for
kandidatvurderingen, ikke for rapportert frikjøling. **Visning** styrer utseendet.

### Endre én kobling

Fra kortversjon 2.0.0 kan du oppdatere uten å velge entiteter på nytt.
Hvis de automatiske valgene stemmer, trenger du ikke gjøre noe.

1. Åpne **Entitetskoblinger**. Trykk på raden eller blyanten for å se hva kortet finner automatisk.
2. Velg en annen entitet under **Manuell kobling** og trykk **Lagre**. **Tilbakestill** går tilbake til automatisk valg for bare denne raden. **Lukk** forkaster et ulagret valg.
3. Lagre selve kortet i Home Assistant når du er ferdig.

For betjening kan du bare velge mellom treff på samme funksjon og aggregat.
Se [alle koblinger og statusfarger](ENTITETSKART.md).

## Oppgradering fra 1.x

1. Oppdater pakken og last siden helt på nytt på PC og mobil. Ved manuell installasjon, oppdater også ressursens versjonsnummer.
2. Behold kortene. Systemair-koblinger finnes på nytt når kortet lastes. Med flere aggregater må du velge aggregat per kort. Mangler et lagret aggregat, bytter ikke kortet til et annet.
3. Valgfritt: **Rediger → Rydd i YAML → Lagre** fjerner utgåtte koblinger. Utseende og de to valgfrie lokale sensorvalgene beholdes. Oppdateringen skriver ikke om dashboardet.

Elektrisk effekt og energi er fjernet fra kortene, uten å endre sensorer eller historikk i HA.
Ildsted bruker «Peis – varighet» i både Cockpit og Kontrollpanel.
For historiske endringer: [endringslogg](CHANGELOG.md). Bruk [1.8.0](https://github.com/stboee/vsr300-cards/releases/tag/v1.8.0) med Systemair Modbus 2.0.0.

## Klikk på verdier i SVG-kortet

Trykk på en verdirad for å åpne den valgte entitetens vanlige HA-vindu med
tilgjengelig historikk. Hele raden er et trykkfelt. Entitetskoblingene i kortets
grafiske editor brukes også her; det kreves ingen nye helpers eller oppsett.

| Område | Separate trykkfelt |
|---|---|
| Inntak | Utetemperatur og eventuell utendørs luftfuktighet |
| Tilluft | Temperatur, estimert luftmengde og RPM |
| Avkast | Estimert luftmengde og RPM |
| Avtrekk | Temperatur og luftfuktighet |
| Veksler / aktiv frikjøling | Vekslerpådrag eller rapportert frikjølingsstatus |
| Ettervarme | Symbol/tekst åpner aktiv-status; prosentverdien åpner pådrag |
| Viftesymboler | RPM for den tilhørende viften |
| Filtre | Aktiv filteralarm har prioritet foran filtervarsel; ved normal status åpnes filteralarmen |
| Modusfelt | Rapportert modus og rapportert resttid åpnes separat |
| Alarmrader | Hver rad åpner sin tilhørende alarm- eller varselentitet |

Historikken kommer fra HA og avhenger av hva som er lagret der. Luftmengden er
fortsatt estimert, og vekslerpådrag er ikke virkningsgrad. Resttidens HA-historikk
viser integrasjonens rapporteringer, mens kortet teller jevnt ned lokalt mellom
rapportene. En utilgjengelig entitet kan åpnes dersom den finnes i HA; en tom
eller manglende entitetskobling får ingen klikkhandling. Tab, Enter og mellomrom
kan også brukes. Trykkfeltene sender ingen styringskommando til aggregatet.

Sideboksene er høyere, med mer avstand mellom verdiene. Topp-/bunnjustering,
SVG-ens totale bredde og skriftstørrelser er beholdt.

## Valg og verdier

- Bakgrunnen rundt aggregatet og modusfeltet følger det aktive HA-temaet. Aggregat og veksler har mørke flater med lys tekst i både lyst og mørkt tema. Luftportenes og alarmenes farger beholder betydningen.
- Viftenes rpm står i høyere informasjonsbokser for Tilluft og Avkast. Inntak og Avkast flukter med aggregatets overkant; Tilluft, Avtrekk og aggregatet har felles underkant. Ettervarmeprosenten er større, og Vekslerpådrag står på én linje. Filtersymboler og varselmerker beholdes uten separate FILTER-tekster.
- Animasjoner: **På** (standard), **Auto – følg enheten** eller **Av**. På animerer også når enheten ber om redusert bevegelse; Auto følger enhetens valg.
- SVG og Kontrollpanel skjuler overskriften som standard. Forklaringskortet viser sin overskrift som standard. **Vis overskrift** og tittelfeltet tilpasses per kort.
- Resttid telles ned lokalt hvert sekund mellom integrasjonens rapporteringer og synkroniseres med nye rapporter. Dette er en beregnet visning; aktiv modus kommer fortsatt fra integrasjonen.
- `≈` markerer integrasjonens estimerte luftmengde. **Vekslerpådrag** er et pådrag, ikke målt virkningsgrad. Ettervarme vises i prosent, uten wattestimat.
- Hvert aktivt tilkoblet alarmsignal får egen rad. A/B/C er samlealarmer og kan overlappe andre indikasjoner.
- Luftveiene og animasjonene er skjematiske.
- **Status og forklaringer** har ni statusfelt som standard, med to valgfrie eksterne funksjoner og forklaringer, lokalt menyvalg (nytt trykk på samme felt lukker teksten), tre kolonner også på mobil, beregnet Huslast. Det krever verken input_select-hjelper eller button-card. Frikjølingskandidaten beregnes i kortet fra integrasjonsverdier og en valgfri eksisterende døgnmaks-sensor. Vurderingen skilles fra integrasjonens rapportering. Trykk på verdiradene i forklaringene for å åpne tilhørende HA-entitet og tilgjengelig historikk. Se [kortet og overgangen fra YAML](EXPLANATIONS.md).

[Entitetskart](ENTITETSKART.md) · [Endringslogg](CHANGELOG.md) ·
[Verifikasjon og begrensninger](VERIFIKASJON.md) · [Kilder](SOURCES.md) · [MIT-lisens](LICENSE)
