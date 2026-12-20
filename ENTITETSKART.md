# Entitetskart – VSR300 Cards 2.0.1

Kortene finner Systemair Modbus 2.1.0-entiteter på valgt SAVE-aggregat. Tabellen viser
interne nøkler, ikke entitetsnavn du skal lime inn. Ved ett aggregat holder det
å angi korttypen. Ved flere velger du aggregat i hvert kort.

**Entitetskoblinger** viser resultatet, også når en entitet er deaktivert.
Kontroller deaktiverte entiteter i HA under Innstillinger → Enheter og tjenester →
Entiteter. Kortet aktiverer dem ikke. «Koblet» betyr at entiteten er identifisert;
den kan fremdeles ha tilstanden `unknown` eller `unavailable`.

- Nøkler som starter med `reg_` er suffikset i integrasjonens `unique_id`
  etter konfigurasjons-ID-en. De andre er `translation_key`. Domenet må også stemme.
- De to lokale kildene velges under **Valgfri sensor**. De kan stå tomme.
- Eldre Systemair-koblinger i `entities` ignoreres. **Rydd i YAML** forenkler et
  gammelt oppsett. Lagre kortet for å beholde endringen.

## Rediger en kobling

Rader som krever oppmerksomhet står først, deretter manuelle og automatiske valg.

| Farge | Status |
|---|---|
| Oransje | Deaktivert, flere treff, lagret valg mangler eller oppslag pågår |
| Rød | Mangler |
| Blå | Manuell |
| Grønn | Automatisk |

Trykk på raden eller blyanten for å se den automatiske koblingen og eventuelle
alternativer. Målesensorer må tilhøre samme aggregat og domene. For betjening må
også nøkkelen stemme. Uten et entydig treff eller gyldig manuelt valg står
koblingen tom. Dersom et lagret valg mangler, viser raden om kortet i stedet
bruker et entydig automatisk treff.

- **Lagre** bruker valget i korteditoren. Overstyringer ligger i `overrides` og
  er knyttet til aggregatets `device_id`.
- **Tilbakestill** fjerner bare overstyringen på denne raden.
- **Lukk**, Esc eller åpning av en annen rad forkaster det ulagrede valget.

Lagre selve kortet i Home Assistant for å beholde endringene. Hvis du bytter
aggregat i korteditoren, fjernes overstyringene for det gamle aggregatet.

## Cockpit / SVG

| Felt | Visning | Domene | Nøkkel |
|---|---|---|---|
| `mode` | Rapportert driftsmodus | `sensor` | `mode_status_text` |
| `outdoor_temperature` | Utetemperatur | `sensor` | `outdoor_temperature` |
| `supply_temperature` | Tilluftstemperatur | `sensor` | `supply_temperature` |
| `extract_temperature` | Avtrekkstemperatur | `sensor` | `extract_temperature` |
| `extract_humidity` | Avtrekk – luftfuktighet | `sensor` | `relative_moisture_extraction` |
| `supply_flow` | Estimert tilluftmengde | `sensor` | `supply_air_flow_rate` |
| `extract_flow` | Estimert avtrekksmengde | `sensor` | `exhaust_air_flow_rate` |
| `supply_rpm` | Tilluftvifte – turtall | `sensor` | `saf_speed_rpm` |
| `extract_rpm` | Avtrekksvifte – turtall | `sensor` | `eaf_speed_rpm` |
| `recovery_output` | Vekslerpådrag (%) | `sensor` | `heat_recovery` |
| `heater_output` | Ettervarmepådrag (%) | `sensor` | `triac_after_manual_override` |
| `heater_active` | Varmefunksjon aktiv | `binary_sensor` | `heating_active` |
| `free_cooling_active` | Frikjøling aktiv | `binary_sensor` | `free_cooling_active` |
| `countdown` | Gjenstående modustid (sekunder) | `sensor` | `reg_countdown_mode_time` |
| `filter_warning` | Filtervarsel | `binary_sensor` | `filter_warning_alarm` |
| `filter_alarm` | Filteralarm | `binary_sensor` | `filter_alarm` |
| `alarm_a` | A-alarm – samlealarm | `binary_sensor` | `a_alarm` |
| `alarm_b` | B-alarm – samlealarm | `binary_sensor` | `b_alarm` |
| `alarm_c` | C-alarm – samlealarm | `binary_sensor` | `c_alarm` |
| `outdoor_humidity` | Utendørs luftfuktighet – valgfri | `sensor` | Valgfri lokal sensor |
| `fireplace_duration` | Innstilt Ildsted-varighet (min) | `number` | `fireplace_mode_duration` |
| `boost_duration` | Innstilt Boost-varighet (min) | `number` | `refresh_mode_duration` |
| `party_duration` | Innstilt Party-varighet (timer) | `number` | `crowded_mode_duration` |
| `away_duration` | Innstilt Borte-varighet (timer) | `number` | `away_mode_duration` |
| `holiday_duration` | Innstilt Ferie-varighet (døgn) | `number` | `holiday_mode_duration` |

## Kontrollpanel

| Felt | Visning | Domene | Nøkkel |
|---|---|---|---|
| `mode` | Rapportert driftsmodus | `sensor` | `mode_status_text` |
| `auto_source` | Auto – rapportert styrekilde | `sensor` | `auto_mode_source` |
| `mode_select` | Modusvalg | `select` | `mode_command` |
| `manual_speed` | Valgt manuell viftehastighet | `select` | `manual_speed` |
| `auto_button` | Auto-knapp | `button` | `set_auto` |
| `low_button` | Lav-knapp | `button` | `fan_low` |
| `normal_button` | Normal-knapp | `button` | `fan_normal` |
| `high_button` | Høy-knapp | `button` | `fan_high` |
| `boost_button` | Boost-knapp | `button` | `set_boost` |
| `party_button` | Party-knapp | `button` | `set_party` |
| `away_button` | Borte-knapp | `button` | `set_away` |
| `holiday_button` | Ferie-knapp | `button` | `set_holiday` |
| `countdown` | Rapportert resttid (sekunder) | `sensor` | `reg_countdown_mode_time` |
| `fireplace_duration` | Innstilt Ildsted-varighet (min) | `number` | `fireplace_mode_duration` |
| `boost_duration` | Innstilt Boost-varighet (min) | `number` | `refresh_mode_duration` |
| `party_duration` | Innstilt Party-varighet (timer) | `number` | `crowded_mode_duration` |
| `away_duration` | Innstilt Borte-varighet (timer) | `number` | `away_mode_duration` |
| `holiday_duration` | Innstilt Ferie-varighet (døgn) | `number` | `holiday_mode_duration` |

## Status og forklaringer

| Felt | Visning | Domene | Nøkkel |
|---|---|---|---|
| `supply_flow` | Estimert tilluftmengde | `sensor` | `supply_air_flow_rate` |
| `extract_flow` | Estimert avtrekksmengde | `sensor` | `exhaust_air_flow_rate` |
| `supply_temperature` | Tilluftstemperatur | `sensor` | `supply_temperature` |
| `extract_temperature` | Avtrekkstemperatur | `sensor` | `extract_temperature` |
| `free_cooling_active` | Frikjøling aktiv | `binary_sensor` | `free_cooling_active` |
| `heater_active` | Varmefunksjon aktiv | `binary_sensor` | `heating_active` |
| `heater_output` | Ettervarmepådrag (%) | `sensor` | `triac_after_manual_override` |
| `mode` | Rapportert driftsmodus | `sensor` | `mode_status_text` |
| `auto_source` | Auto – rapportert styrekilde | `sensor` | `auto_mode_source` |
| `free_cooling_enabled` | Frikjøling – tillatt | `switch` | `free_cooling` |
| `eco_enabled` | ECO – aktivert | `switch` | `eco_mode` |
| `eco_active` | ECO – rapportert aktiv | `binary_sensor` | `eco_mode_active` |
| `cooker_hood_active` | Kjøkkenhette – rapportert aktiv | `binary_sensor` | `cooker_hood_active` |
| `supply_rpm` | Tilluftvifte – turtall | `sensor` | `saf_speed_rpm` |
| `extract_rpm` | Avtrekksvifte – turtall | `sensor` | `eaf_speed_rpm` |
| `outdoor_temperature` | Utetemperatur | `sensor` | `outdoor_temperature` |
| `free_cooling_state` | Frikjøling – rapportert tilstand (valgfri) | `sensor` | `reg_free_cooling_state` |
| `free_cooling_reliable` | Frikjøling – temperaturer pålitelige (valgfri) | `binary_sensor` | `free_cooling_reliable_temperatures` |
| `outdoor_max_24h` | Utetemperatur – maks siste 24t (valgfri) | `sensor` | Valgfri lokal sensor |
| `free_cooling_day_min` | Frikjøling – daggrense (°C, valgfri) | `number` | `free_cooling_daytime_min_temp` |
| `free_cooling_night_high` | Frikjøling – natt høy (°C, valgfri) | `number` | `free_cooling_night_high_limit` |
| `free_cooling_night_low` | Frikjøling – natt lav (°C, valgfri) | `number` | `free_cooling_night_low_limit` |
| `free_cooling_room_cancel` | Frikjøling – rom avbryt (°C, valgfri) | `number` | `free_cooling_room_cancel_temp` |
| `cooling_start_hour` | Frikjøling – start time (valgfri) | `number` | `free_cooling_start_time_h` |
| `cooling_start_minute` | Frikjøling – start minutt (valgfri) | `number` | `free_cooling_start_time_m` |
| `cooling_end_hour` | Frikjøling – slutt time (valgfri) | `number` | `free_cooling_end_time_h` |
| `cooling_end_minute` | Frikjøling – slutt minutt (valgfri) | `number` | `free_cooling_end_time_m` |
| `supply_setpoint` | Tilluftsettpunkt (valgfri) | `number` | `supply_air_setpoint` |
| `eco_offset` | ECO – senking av ettervarmegrense (valgfri) | `number` | `eco_heat_offset` |
| `overheat_temperature` | Overheat-temperatur (valgfri) | `sensor` | `reg_overheat_temperature` |
| `air_quality` | Rapportert luftkvalitetsnivå (valgfri) | `sensor` | `iaq_level_text` |
| `regulation_mode` | Reguleringstype | `sensor` | `regulation_mode_text` |
| `active_season` | Behovsstyring – sesong | `sensor` | `active_season` |
| `recovery_output` | Vekslerpådrag (%) | `sensor` | `heat_recovery` |
| `recovery_efficiency` | Beregnet temperaturvirkningsgrad | `sensor` | `heat_recovery_efficiency` |
| `exhaust_temperature` | Beregnet avkasttemperatur | `sensor` | `calculated_exhaust_temperature` |
| `legacy_triac` | Eldre TRIAC-råsignal (IR14381) | `sensor` | `reg_triac_control_signal` |
| `legacy_eco` | Eldre ECO-status (IR2506) | `binary_sensor` | `eco_function_active` |
| `pressure_guard_active` | Trykkvakt – rapportert funksjon | `binary_sensor` | `pressure_guard_active` |

## Innstillinger

| Felt | Visning | Domene | Nøkkel |
|---|---|---|---|
| `supply_setpoint` | Tilluftsettpunkt (valgfri) | `number` | `supply_air_setpoint` |
| `eco_enabled` | ECO – aktivert | `switch` | `eco_mode` |
| `eco_offset` | ECO – senking av ettervarmegrense (valgfri) | `number` | `eco_heat_offset` |
| `regulation_mode` | Reguleringstype | `sensor` | `regulation_mode_text` |
| `free_cooling_enabled` | Frikjøling – tillatt | `switch` | `free_cooling` |
| `free_cooling_active` | Frikjøling aktiv | `binary_sensor` | `free_cooling_active` |
| `free_cooling_day_min` | Frikjøling – daggrense (°C, valgfri) | `number` | `free_cooling_daytime_min_temp` |
| `free_cooling_night_high` | Frikjøling – natt høy (°C, valgfri) | `number` | `free_cooling_night_high_limit` |
| `free_cooling_night_low` | Frikjøling – natt lav (°C, valgfri) | `number` | `free_cooling_night_low_limit` |
| `free_cooling_room_cancel` | Frikjøling – rom avbryt (°C, valgfri) | `number` | `free_cooling_room_cancel_temp` |
| `cooling_start_hour` | Frikjøling – start time | `number` | `free_cooling_start_time_h` |
| `cooling_start_minute` | Frikjøling – start minutt | `number` | `free_cooling_start_time_m` |
| `cooling_end_hour` | Frikjøling – slutt time | `number` | `free_cooling_end_time_h` |
| `cooling_end_minute` | Frikjøling – slutt minutt | `number` | `free_cooling_end_time_m` |
| `cooling_min_supply` | Frikjøling – minste tilluftnivå | `select` | `free_cooling_min_saf` |
| `cooling_min_extract` | Frikjøling – minste avtrekksnivå | `select` | `free_cooling_min_eaf` |
