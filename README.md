# VSR300 Cards 2.0.1

Four Home Assistant dashboard cards for the Systemair SAVE VSR300 and
[Systemair Modbus 2.1.0](https://github.com/Howard0000/home-assistant-systemair-modbus/releases/tag/v2.1.0).
Add a card and it finds your SAVE unit. If you have multiple units, choose one in each editor.
Card labels are in Norwegian. Reference environment: Home Assistant 2026.12.3.

[Norsk veiledning](README.nb.md) · [Upgrading from 1.x](#upgrading-from-1x)

## Install through the Marketplace (Home Assistant 2026.11 or later)

1. Open **Settings → Marketplace → Add from link**.
2. Add **`https://github.com/stboee/vsr300-cards`** as type **Dashboard**, and install VSR300 Cards. Connect GitHub if prompted.
3. Fully reload the browser and add the cards from the card picker.

The Marketplace adds the dashboard resource automatically when managed by HA.
Existing HACS installations carry over to the Marketplace and do not need to be added again.

## Install with HACS — for older Home Assistant versions

1. In HACS, open the three-dot menu and select **Custom repositories**.
2. Add **`https://github.com/stboee/vsr300-cards`**, select type **Dashboard** (Plugin/Lovelace in older HACS versions), and add the repository.
3. Open VSR300 Cards in HACS and download the latest release.
4. Fully reload the browser and add **Systemair SVG**, **Systemair Kontrollpanel**, and optionally **Systemair Status og forklaringer** and **Systemair Innstillinger** from the dashboard card picker.

HACS registers the dashboard resource automatically; no manual resource entry
is needed for this installation method.

When switching from manual installation, remove the old
`/local/vsr300/vsr300-cards.js?...` resource so that the cards are loaded only
once through HACS. Keep the existing card configurations.

## Manual installation

1. Download [vsr300-cards.js](vsr300-cards.js) using GitHub's **Download raw file** button.
2. Copy it to `/config/www/vsr300/vsr300-cards.js` in Home Assistant. Create the `vsr300` folder if needed.
3. Add a dashboard resource with URL **`/local/vsr300/vsr300-cards.js?v=2.0.1`** and type **JavaScript module**.
4. Fully reload the browser, edit the dashboard and add the cards you want from the card picker.

## Configure the cards

One unit needs only the card type. For example:

```yaml
type: custom:vsr300-svg-card
```

| Card | Example | Optional local sensor |
|---|---|---|
| Systemair SVG (Cockpit) | [YAML](examples/01-SVG.yaml) | Outdoor humidity |
| Systemair Kontrollpanel (controls) | [YAML](examples/02-Kontrollpanel.yaml) | None |
| Systemair Status og forklaringer (explanations) | [YAML](examples/03-Status-og-forklaringer.yaml) | [Rolling 24-hour outdoor maximum](FREE-COOLING.md) |
| Systemair Innstillinger (settings) | [YAML](examples/04-Innstillinger.yaml) | None |

The editor shows the unit and matched entities. Open **Entitetskoblinger** for missing,
ambiguous or disabled entries. A match does not imply a live reading. Some diagnostic
sensors ship disabled. To use them, enable the desired entities under **Settings →
Devices & services → Entities**. Without the countdown sensor, timed modes show
“Resttid ukjent” (remaining time unknown).

Use **Valgfri sensor** for local inputs. The outdoor maximum is only needed for the
free-cooling candidate assessment. **Visning** controls appearance.

### Change a single binding

Upgrading from cards 2.0.0 keeps your selections. If the automatic matches are
correct, no action is needed.

1. Open **Entitetskoblinger** and tap a row or its pencil to see the automatic match.
2. Choose an alternative under **Manuell kobling** and press **Lagre** to apply it in the editor. **Tilbakestill** restores automatic matching for just that row. **Lukk** discards the pending choice.
3. Save the card in Home Assistant to keep your changes.

For controls, only matches for the same function on the same unit are offered.
See the [mapping reference and status colours](ENTITETSKART.md).

## Upgrading from 1.x

1. Update the package and fully reload each browser or app. Manual installs: also update the resource version.
2. Keep your cards. Systemair bindings are resolved again on load. With multiple units choose one per card. A missing pinned unit will not be replaced with a different one.
3. Optional: **Edit → Rydd i YAML → Save** removes obsolete bindings. Appearance and the two optional local sensor selections are kept. Upgrading does not rewrite the dashboard.

Electrical power and energy are no longer displayed. HA sensors and history are unaffected.
Cockpit and Control both use the Fireplace duration number. See [release history](CHANGELOG.md).
For Systemair Modbus 2.0.0 use [1.8.0](https://github.com/stboee/vsr300-cards/releases/tag/v1.8.0).

## Tap values in the SVG card

Tap a value row to open its mapped entity in Home Assistant's standard more-info
dialog, with whatever history HA has recorded. The whole row is a target, using
the existing entity mappings in the visual editor. No helpers or additional
configuration are required.

- Each temperature, humidity, estimated airflow and RPM row opens separately.
- Fan symbols open their RPM sensor. The exchanger opens recovery output;
  when free cooling is displayed, that component opens reported cooling status.
- The heater symbol/label opens the active-status binary sensor; the percentage
  opens the output sensor. These remain distinct signals.
- Filters open the active alarm ahead of warning, or the alarm entity when both
  are inactive. Each alarm row opens its own entity.
- Mode and remaining time open separately. Countdown history contains integration
  reports, while the visible card ticks locally between reports.

The side boxes are taller with more row spacing, preserving top/bottom alignment,
overall SVG width and font sizes. Tab, Enter and Space are supported. An existing
unavailable entity still opens; empty or nonexistent mappings have no action.
These actions only open entity details; they do not control the unit. Airflows
remain estimates, recovery output remains a reported control output rather than
thermal efficiency, and no new history is created by the card.

## Options and displayed values

- The outer cockpit background and mode panel follow the active Home Assistant theme. The unit and heat exchanger retain a dark appearance with light text in both light and dark themes. Air-port and alarm colours retain their meaning.
- Fan RPM is shown in the taller Tilluft and Avkast information boxes. Inntak and Avkast align with the unit top; Tilluft, Avtrekk and the unit share one bottom edge. Heater percentage is enlarged; Vekslerpådrag appears on one line. Filter symbols and warning badges remain visible without separate FILTER captions.
- Animations: **På** (default), **Auto – følg enheten**, or **Av**. On animates even when the device requests reduced motion; Auto follows that preference.
- SVG and control headings are hidden by default. The explanations card shows its heading by default. **Vis overskrift** and the title field configure this per card.
- Remaining mode time counts down locally each second between integration reports and resynchronises with new reports. This is a display estimate; the active mode continues to come from the integration.
- `≈` marks the integration's estimated airflow. **Vekslerpådrag** is control output, not measured heat-recovery efficiency. Heater output is shown in percent, without a watt estimate.
- Each active configured alarm signal gets its own row. A/B/C are summary alarms and may overlap other indications.
- The air paths and animations are schematic.
- **Status og forklaringer** has nine default status topics plus two optional external functions and explanations, local open/close selection (tap the same tile again to close), three columns on mobile, and calculated house load. It needs neither an input_select helper nor button-card. Free-cooling candidacy is calculated in the card from integration values and an optional existing HA 24-hour maximum sensor, clearly separate from integration reports. Tap the entity rows inside explanations to open their mapped HA entity and available history. See [explanations card and migration](EXPLANATIONS.md).

![Cards rendered with simulated values](images/overview-simulated.png)

![Light theme rendered with simulated values](images/overview-light-simulated.png)



![Optional settings card with simulated values](images/settings-mobile-simulated.png)

*Simulated HA values. Preview icons use the local Material Design Icons font; Home Assistant renders its own icons.*

[Entity bindings](ENTITETSKART.md) · [Changelog](CHANGELOG.md) ·
[Verification and test limits](VERIFIKASJON.md) · [Sources](SOURCES.md) · [MIT license](LICENSE)
