# Innstillinger – kortpakke 2.0.0

Et valgfritt fjerde kort i samme JavaScript-pakke. Oppdater gjennom Markedsplassen eller HACS,
last dashboardet på nytt og legg til **Systemair Innstillinger** fra kortvelgeren:

```yaml
type: custom:vsr300-settings-card
```

Et komplett eksempel finnes i [04-Innstillinger.yaml](examples/04-Innstillinger.yaml).
Kortet finner alle innstillingene automatisk. Ved flere aggregater velges ett per kort.

## To temaer

| Tema | Innhold |
|---|---|
| Temperatur og ECO | Temperatursettpunkt, ECO-valg, senking av ettervarmegrensen og kort avlesning av reguleringsmåte. |
| Frikjøling | Tillatelse, separat aktiv-status, start/slutt, temperaturgrenser og minste tilluft-/avtrekksnivå. |

Trykk på et temafelt for å åpne det, og på samme felt igjen for å lukke.
Temaene kan skjules enkeltvis i editoren. Utvidede grenser ligger under
**Flere innstillinger**. Systeminformasjon er tatt ut av kortet fra 1.4.1.

## Endre et valg

- **Tall:** skriv en verdi eller bruk pluss/minus, og velg **Bruk**. Grenser og
  trinn hentes fra entitetens `min`, `max` og `step`. Manglende metadata eller
  utilgjengelig verdi deaktiverer redigeringen; kortet gjetter ikke grenser.
- **Brytere:** trykk På/Av for ECO eller frikjøling. Ukjent status gir ingen handling.
- **Klokkeslett:** velg start/slutt og trykk Bruk. Native klokkevelgere følger
  nettleserens visning; tiden sendes som time og minutt. I Systemair Modbus
  2.1.0 må både start og slutt være fra **21:00 til 08:59**. 22:30–07:15 er
  gyldig. 20:59 og 09:00 avvises før noe blir sendt, også når bare minuttet
  er endret. Rett klokkeslettet i feltet før du trykker Bruk.
- **Viftenivå:** velg et av alternativene HA leverer, og trykk Bruk.

Ulagrede valg beholdes ved vanlige HA-oppdateringer. Endring av kortoppsett
rydder utkast. **Innstilling sendt** er en kvittering på tjenestekallet;
rapportert verdi endres først ved nye HA-data. Feil beholder utkastet.
Nye innsendinger blokkeres mens et kall pågår.

Klokkeslett bruker to number-entiteter. Begge valideres før sending, men
endringen er ikke atomisk. Delvis feil vises uten automatisk tilbakerulling.

## Modusvarigheter i Kontrollpanel

| Modus | Systemair Modbus 2.1.0 |
|---|---|
| Ildsted | 1–60 minutter |
| Boost | 1–240 minutter |
| Party | 1–8 timer |
| Borte | 1–72 timer |
| Ferie | 1–365 døgn |

Kortet henter varighetsgrenser fra hver enkelt tallentitet.

Fra 1.7.1 viser aktiv Ildsted, Boost, Party, Borte eller Ferie en lokal
nedtelling, med samme beregning som Cockpit. Den utvidede modusvisningen viser
også resttiden og kan åpne resttidssensorens vanlige HA-historikk.

Kontrollpanel og Cockpit finner automatisk samme resttidssensor. Hvis denne er
deaktivert eller utilgjengelig, viser kortet **Resttid ukjent**.
De inaktive modusene viser innstilt varighet.

Nedtellingen starter først når HA rapporterer en aktiv tidsstyrt modus. Den
synkroniseres med nye resttidsrapporter og beregner forløpt tid mellom disse.
Ved 0:00 beholdes rapportert modus til HA melder noe annet; kortet avslutter
ikke ventilasjon eller velger en annen modus. Ingen ekstra polling innføres.

Ved **Lagre** eller **Lagre og start** kan number-entiteten fortsatt vise gammel
varighet en stund. Kortet beholder da den sendte verdien i redigeringsfeltet,
tydelig merket **Sendt … Venter på bekreftet varighet fra HA**. Den sist rapporterte
verdien vises separat. Dette er en kvittering på tjenestekallet, ikke en endring
av HA-tilstanden eller en fysisk bekreftelse. Et uendret gammelt svar regnes ikke
som bekreftelse. Ny bekreftet eller annen endret verdi fra HA overtar visningen.

Pluss/minus bruker den viste sendte verdien. En bevisst endring tilbake til den
gamle HA-verdien sendes også, selv om den gamle rapporteringen fortsatt er lik
denne verdien. Sendt-markeringen gjelder bare denne kortøkten og ryddes ved
nytt kortoppsett eller sideinnlasting.

Trykk direkte på Ildsted, Boost, Party, Borte eller Ferie. Ett felt åpnes
under modusknappene; nytt trykk på samme modus lukker. Åpning og lukking sender
ingen kommando. Den tidligere separate Varigheter-knappen er fjernet.

- **Lagre** sender bare native varighet, uten startkommando.
- **Lagre og start** sender varighet først og deretter moduskommando. Uendret,
  allerede rapportert varighet trenger ikke sendes på nytt.
- **Lukk** lukker uten å sende noe; det stopper ikke ventilasjonen. Utkast bevares.

Lagring og start er to separate operasjoner. Feilet lagring hindrer start.
Feilet start etter vellykket lagring vises eksplisitt uten tilbakerulling.
Betjeningen blokkeres gjennom hele sekvensen for å hindre doble kommandoer.
Før start brukes fortsatt den eksisterende modusbekreftelsen. Avbryt i
bekreftelsen sender verken varighet eller startkommando.

Både Kontrollpanel og Cockpit finner **Peis – varighet** (number, 1–60 minutter
i Systemair Modbus 2.1.0). Den tidligere sensorkoblingen erstattes automatisk.
Uten tilgjengelig tallentitet med gyldige grenser kan du fortsatt velge **Start**
dersom modusvalget er tilgjengelig. Da brukes varigheten i aggregatet.

## Fordeling og avgrensning

| Opplysning eller funksjon | Plassering |
|---|---|
| Temperaturer, luftmengdeestimater og RPM | Cockpit og relevante forklaringer. |
| Temperaturregulering og ECO-prinsipp | Temperatur- og ECO-forklaringen; settpunkt/valg i Innstillinger. |
| Behovsstyringens sesong | Auto-forklaringen. |
| Filtervarsler og grafikk | Cockpit. Filterskift og periode endres på aggregatets panel. |
| Modus og varighet | Kontrollpanel. |
| Integrasjons- og HA-opplysninger | HAs egne enhets-/integrasjonssider. |

Betjening bruker bare `button.press`, `number.set_value`, `select.select_option` og eksplisitt
`switch.turn_on` / `switch.turn_off` på valgte entiteter. Howard eier Modbus.
Kortet lager ingen helpers, sensorer, automasjoner eller bakgrunnspolling.
Det finnes ingen Stopp- eller Filter byttet-knapp i pakken.

Rydd i YAML fjerner gamle koblinger fra editorens oppsett. Ingen HA-entiteter slettes.
Filteralarmer vises fortsatt i Cockpit.

## English quick guide

Both free-cooling times must be within 21:00–08:59. Invalid times never send either part of the time.

Settings has two sections: temperature/ECO and free cooling. Mode durations are
in the control card: tap a timed mode directly. Save only sends the duration;
Save and start waits for that service before sending the mode command. Close
sends nothing and retains drafts. Fireplace is editable with the native number
entity (Systemair Modbus 2.1.0), now shared with Cockpit.
Failed saves prevent Start; partial failure is explicit, without rollback.

All bindings are automatic for one SAVE unit. Retired System and Filter fields are
ignored; Cockpit filter alarms remain available. Native limits, explicit Apply,
error reporting and integration-owned Modbus communication are preserved.

![Innstillinger med simulerte HA-verdier](images/settings-mobile-simulated.png)

![Modusvalg med simulerte HA-verdier](images/control-duration-chooser-simulated.png)

![Én valgt varighet med simulerte HA-verdier](images/control-durations-simulated.png)
