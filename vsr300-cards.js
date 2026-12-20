/* VSR300 custom cards · version 2.0.1 · 2026-12-21
 * SPDX-License-Identifier: MIT
 * Copyright (c) 2026 stboee
 * Based on Systemair SVG / Kontrollpanel 4.8.1.
 * Uses Home Assistant states and services; Howard owns all Modbus communication.
 * Resolve SAVE entities by device and integration metadata, never by display names.
 * Source and local verification: see README.md and VERIFIKASJON.md.
 */
(() => {
  'use strict';
  const VERSION = '2.0.1';
  const FIELD = (key, label, domain, registryKey, extra = {}) => ({ key, label, domain, registryKey, ...extra });
  const SVG_FIELDS = [
    FIELD('mode', 'Rapportert driftsmodus', 'sensor', 'mode_status_text'),
    FIELD('outdoor_temperature', 'Utetemperatur', 'sensor', 'outdoor_temperature'),
    FIELD('supply_temperature', 'Tilluftstemperatur', 'sensor', 'supply_temperature'),
    FIELD('extract_temperature', 'Avtrekkstemperatur', 'sensor', 'extract_temperature'),
    FIELD('extract_humidity', 'Avtrekk – luftfuktighet', 'sensor', 'relative_moisture_extraction'),
    FIELD('supply_flow', 'Estimert tilluftmengde', 'sensor', 'supply_air_flow_rate'),
    FIELD('extract_flow', 'Estimert avtrekksmengde', 'sensor', 'exhaust_air_flow_rate'),
    FIELD('supply_rpm', 'Tilluftvifte – turtall', 'sensor', 'saf_speed_rpm'),
    FIELD('extract_rpm', 'Avtrekksvifte – turtall', 'sensor', 'eaf_speed_rpm'),
    FIELD('recovery_output', 'Vekslerpådrag (%)', 'sensor', 'heat_recovery'),
    FIELD('heater_output', 'Ettervarmepådrag (%)', 'sensor', 'triac_after_manual_override'),
    FIELD('heater_active', 'Varmefunksjon aktiv', 'binary_sensor', 'heating_active'),
    FIELD('free_cooling_active', 'Frikjøling aktiv', 'binary_sensor', 'free_cooling_active'),
    FIELD('countdown', 'Gjenstående modustid (sekunder)', 'sensor', 'reg_countdown_mode_time', { optional: true }),
    FIELD('filter_warning', 'Filtervarsel', 'binary_sensor', 'filter_warning_alarm'),
    FIELD('filter_alarm', 'Filteralarm', 'binary_sensor', 'filter_alarm'),
    FIELD('alarm_a', 'A-alarm – samlealarm', 'binary_sensor', 'a_alarm', { optional: true, group: 'Alarmer' }),
    FIELD('alarm_b', 'B-alarm – samlealarm', 'binary_sensor', 'b_alarm', { optional: true, group: 'Alarmer' }),
    FIELD('alarm_c', 'C-alarm – samlealarm', 'binary_sensor', 'c_alarm', { optional: true, group: 'Alarmer' }),
    FIELD('outdoor_humidity', 'Utendørs luftfuktighet – valgfri', 'sensor', '', { optional: true, group: 'Valgfrie kilder' }),
    FIELD('fireplace_duration', 'Innstilt Ildsted-varighet (min)', 'number', 'fireplace_mode_duration', { optional: true, group: 'Varigheter for fremdriftslinjen' }),
    FIELD('boost_duration', 'Innstilt Boost-varighet (min)', 'number', 'refresh_mode_duration', { optional: true, group: 'Varigheter for fremdriftslinjen' }),
    FIELD('party_duration', 'Innstilt Party-varighet (timer)', 'number', 'crowded_mode_duration', { optional: true, group: 'Varigheter for fremdriftslinjen' }),
    FIELD('away_duration', 'Innstilt Borte-varighet (timer)', 'number', 'away_mode_duration', { optional: true, group: 'Varigheter for fremdriftslinjen' }),
    FIELD('holiday_duration', 'Innstilt Ferie-varighet (døgn)', 'number', 'holiday_mode_duration', { optional: true, group: 'Varigheter for fremdriftslinjen' }),
  ];
  const CONTROL_FIELDS = [
    FIELD('mode', 'Rapportert driftsmodus', 'sensor', 'mode_status_text'),
    FIELD('auto_source', 'Auto – rapportert styrekilde', 'sensor', 'auto_mode_source'),
    FIELD('mode_select', 'Modusvalg', 'select', 'mode_command'),
    FIELD('manual_speed', 'Valgt manuell viftehastighet', 'select', 'manual_speed'),
    FIELD('auto_button', 'Auto-knapp', 'button', 'set_auto'),
    FIELD('low_button', 'Lav-knapp', 'button', 'fan_low'),
    FIELD('normal_button', 'Normal-knapp', 'button', 'fan_normal'),
    FIELD('high_button', 'Høy-knapp', 'button', 'fan_high'),
    FIELD('boost_button', 'Boost-knapp', 'button', 'set_boost'),
    FIELD('party_button', 'Party-knapp', 'button', 'set_party'),
    FIELD('away_button', 'Borte-knapp', 'button', 'set_away'),
    FIELD('holiday_button', 'Ferie-knapp', 'button', 'set_holiday'),
    FIELD('countdown', 'Rapportert resttid (sekunder)', 'sensor', 'reg_countdown_mode_time', { optional: true }),
    FIELD('fireplace_duration', 'Innstilt Ildsted-varighet (min)', 'number', 'fireplace_mode_duration', { optional: true, group: 'Innstilte varigheter' }),
    FIELD('boost_duration', 'Innstilt Boost-varighet (min)', 'number', 'refresh_mode_duration', { optional: true, group: 'Innstilte varigheter' }),
    FIELD('party_duration', 'Innstilt Party-varighet (timer)', 'number', 'crowded_mode_duration', { optional: true, group: 'Innstilte varigheter' }),
    FIELD('away_duration', 'Innstilt Borte-varighet (timer)', 'number', 'away_mode_duration', { optional: true, group: 'Innstilte varigheter' }),
    FIELD('holiday_duration', 'Innstilt Ferie-varighet (døgn)', 'number', 'holiday_mode_duration', { optional: true, group: 'Innstilte varigheter' }),
  ];
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const state = (states, id) => id && states[id] ? states[id].state : undefined;
  const number = (states, id) => {
    const raw = state(states, id);
    if (raw === undefined || raw === null || String(raw).trim() === '' || ['unknown', 'unavailable'].includes(raw)) return null;
    const result = Number(raw);
    return Number.isFinite(result) ? result : null;
  };
  const binary = (states, id) => state(states, id) === 'on' ? true : state(states, id) === 'off' ? false : null;
  const MODE_NAMES = { auto: 'Auto', manual_stop: 'Manuell – Stopp', manual_low: 'Manuell – Lav', manual_normal: 'Manuell – Normal', manual_high: 'Manuell – Høy', manual_unknown: 'Manuell – Ukjent', party: 'Party', boost: 'Boost', fireplace: 'Ildsted', away: 'Borte', holiday: 'Ferie', cooker_hood: 'Kjøkkenhette', vacuum_cleaner: 'Støvsuger', cdi1: 'CDI1', cdi2: 'CDI2', cdi3: 'CDI3', pressure_guard: 'Trykkvakt' };
  const AUTO_NAMES = { week_schedule: 'Styres av ukeprogram', demand_control: 'Behovsstyring', external_control: 'Ekstern styring', configuration_fault: 'Konfigurasjonsfeil' };
  const TIMED = { fireplace: ['fireplace_duration', 60], boost: ['boost_duration', 60], party: ['party_duration', 3600], away: ['away_duration', 3600], holiday: ['holiday_duration', 86400] };
  function modeTiming(card) {
    const states = card._hass?.states || {}, e = card._config?.entities || {};
    const mode = state(states, e.mode), timed = Object.hasOwn(TIMED, mode) ? TIMED[mode] : undefined;
    if (!timed) {
      card._countdownSample = undefined;
      const known = Object.hasOwn(MODE_NAMES, mode);
      return { text: known ? 'Ikke tidsstyrt' : 'Modus ukjent', pct: known ? 100 : 0, running: false };
    }
    const raw = number(states, e.countdown), entity = states[e.countdown];
    if (raw === null || raw < 0) {
      card._countdownSample = undefined;
      return { text: 'Resttid ukjent', pct: 0, running: false };
    }
    // A report anchors the local display clock; other entity updates do not.
    // HA's last_reported may be absent from frontend states, so use last_updated.
    const reported = [entity?.last_reported, entity?.last_updated, entity?.last_changed]
      .map(value => ({ value, ms: typeof value === 'string' ? Date.parse(value) : NaN }))
      .find(stamp => Number.isFinite(stamp.ms));
    const signature = JSON.stringify([e.mode, e.countdown, mode, raw, reported?.value ?? null]);
    const now = Date.now();
    if (signature !== card._countdownSample?.signature) {
      const observedAt = reported ? Math.min(now, reported.ms) : now;
      card._countdownSample = { signature, deadline: observedAt + raw * 1000 };
    }
    // Use elapsed time, not a decrement per tick: background throttling must not drift.
    const seconds = Math.max(0, Math.min(raw, (card._countdownSample.deadline - now) / 1000));
    const remaining = Math.ceil(seconds);
    const [durationRole, scale] = timed, duration = number(states, e[durationRole]);
    const total = duration !== null && duration > 0 ? duration * scale : null;
    const pct = total === null ? 0 : Math.max(0, Math.min(100, seconds / total * 100));
    let text;
    if (remaining >= 86400) text = `${Math.floor(remaining / 86400)}d ${Math.floor(remaining % 86400 / 3600)}t igjen`;
    else if (remaining >= 3600) text = `${Math.floor(remaining / 3600)}t ${Math.floor(remaining % 3600 / 60)}m igjen`;
    else text = `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, '0')} igjen`;
    return { text, pct, running: seconds > 0 };
  }
  const PLATFORM = 'systemair_modbus';
  const snapshots = new WeakMap();

  // HA's display registry is immutable between registry changes. Share a single
  // metadata lookup across cards, even across unrelated registry updates.
  function registryFor(hass) {
    const owner = hass.connection || hass.entities;
    if (!owner) return null;
    const previous = snapshots.get(owner);
    if (previous && previous.source === hass.entities) return previous;
    const entries = Object.values(hass.entities || {}).filter(e =>
      e.platform === PLATFORM && e.device_id && e.entity_id && !e.disabled_by);
    const signature = JSON.stringify(entries.map(e => [e.entity_id, e.device_id, e.translation_key, e.unique_id]));
    if (previous && signature === previous.signature && !previous.failed) {
      previous.source = hass.entities;
      return previous;
    }
    const snapshot = { source: hass.entities, signature, entries };
    snapshots.set(owner, snapshot);
    // Raw diagnostic sensors have no translation_key in Systemair Modbus 2.1.
    const ids = entries.filter(e => !e.translation_key && !e.unique_id && e.entity_id.startsWith('sensor.'))
      .map(e => e.entity_id);
    if (ids.length) {
      snapshot.pending = Promise.resolve().then(() =>
        hass.callWS({ type: 'config/entity_registry/get_entries', entity_ids: ids })
      ).then(data => {
        snapshot.entries = entries.map(e => {
          const full = data[e.entity_id];
          return full && full.platform === PLATFORM && full.device_id === e.device_id &&
            !full.disabled_by && full.entity_id === e.entity_id ? full : e;
        });
      }).catch(() => { snapshot.failed = true; })
        .finally(() => { snapshot.pending = null; });
    }
    return snapshot;
  }

  // Only the editor needs disabled entries. HA doesn't include them in
  // hass.entities, nor can get_entries query them without knowing their IDs.
  function diagnosticsFor(hass, snapshot) {
    return snapshot.diagnostics ??= Promise.resolve().then(() =>
      hass.callWS({ type: 'config/entity_registry/list' })
    ).then(rows => rows.filter(e => e.platform === PLATFORM && e.device_id && e.disabled_by))
      .catch(() => { snapshot.diagnosticError = true; return []; });
  }

  function matches(field, entry) {
    if (!field.registryKey || !entry.entity_id.startsWith(field.domain + '.')) return false;
    if (field.registryKey.startsWith('reg_')) {
      return entry.unique_id === entry.config_entry_id + '_' + field.registryKey;
    }
    return entry.translation_key === field.registryKey;
  }

  function deviceLabel(hass, id) {
    const device = hass.devices?.[id];
    const name = device?.name_by_user || device?.name || device?.model || 'Systemair SAVE';
    const area = hass.areas?.[device?.area_id]?.name;
    return [name, area].filter(Boolean).join(' · ');
  }

  function discover(config, fields, snapshot, disabled = [], previousDevice = '') {
    const rows = snapshot?.entries || [];
    // Avoid claiming other controller families from the same integration.
    const devices = [...new Set(rows.filter(e => ['mode_status_text', 'heating_active',
      'heat_recovery_efficiency', 'free_cooling_active', 'fireplace_mode_duration']
      .includes(e.translation_key)).map(e => e.device_id))];
    const requested = config.device_id || (devices.length <= 1 ? previousDevice : '');
    const device = requested ? (devices.includes(requested) ? requested : '') :
      (devices.length === 1 ? devices[0] : '');
    const message = device ? '' : requested ? 'Valgt aggregat finnes ikke. Kontroller aggregatet i kortoppsettet.' :
      devices.length > 1 ? 'Flere SAVE-aggregater funnet. Velg aggregat i kortoppsettet.' :
      'Finner ikke noe SAVE-aggregat. Kontroller Systemair Modbus og entitetsregisteret.';
    const own = rows.filter(e => e.device_id === device);
    const entities = {}, bindings = [];
    for (const field of fields) {
      const key = field.key;
      if (!field.registryKey) {
        entities[key] = config.entities?.[key] || '';
        continue;
      }
      const options = own.filter(e => matches(field, e));
      const readable = ['sensor', 'binary_sensor'].includes(field.domain);
      const choices = readable ? own.filter(e => e.entity_id.startsWith(field.domain + '.')) : options;
      const manual = config.overrides?.[key];
      const selected = manual ? choices.find(e => e.entity_id === manual) : null;
      const automatic = options.length === 1 ? options[0].entity_id : '';
      const id = selected?.entity_id || automatic;
      const inactive = !id && disabled.find(e => e.device_id === device && matches(field, e));
      const status = id ? (selected ? 'Manuell' : 'Automatisk') : options.length > 1 ? 'Flere treff' :
        inactive ? 'Deaktivert' : snapshot?.pending && field.registryKey.startsWith('reg_') ? 'Henter …' : 'Mangler';
      bindings.push({ field, id, status, choices, inactive, automatic, multiple: options.length > 1, stale: !!manual && !selected });
      entities[key] = id;
    }
    return { devices, device, message, entities, bindings };
  }

  function compactConfig(config, fields) {
    const result = { ...config };
    delete result.entities;
    delete result.overrides;
    for (const key of ['show_filter', 'show_system', 'show_electric']) delete result[key];
    // Old Systemair IDs are hints from a specific installation, not authority
    // to write. Keep only explicitly selected local sensors and v2 choices.
    for (const f of fields) {
      const group = f.registryKey ? 'overrides' : 'entities';
      const value = config[group]?.[f.key];
      if (typeof value === 'string' && /^[a-z_]+\.[a-z0-9_]+$/.test(value.trim())
          && value.trim().startsWith(f.domain + '.')) {
        (result[group] ??= {})[f.key] = value.trim();
      }
    }
    if (!result.device_id) delete result.device_id;
    return result;
  }

  function normalize(config, fields, title, supportsAnimation) {
    if (!config || typeof config !== 'object' || Array.isArray(config)) throw new Error('Kortoppsettet må være et objekt.');
    for (const prop of ['entities', 'overrides']) {
      if (config[prop] != null && (typeof config[prop] !== 'object' || Array.isArray(config[prop]))) throw new Error(prop + ' må inneholde entitetskoblinger.');
    }
    if (config.device_id != null && typeof config.device_id !== 'string') throw new Error('Ugyldig aggregat-ID.');
    if (config.show_title != null && typeof config.show_title !== 'boolean') throw new Error('Vis overskrift må være på eller av.');
    const result = { ...compactConfig(config, fields), title: config.title === undefined ? title : String(config.title ?? ''), show_title: config.show_title ?? false };
    if (supportsAnimation) {
      result.animation = config.animation ?? 'on';
      if (!['on', 'auto', 'off'].includes(result.animation)) throw new Error('Animasjoner må være on, auto eller off.');
    }
    return result;
  }
  const SHARED_STYLE = `
    :host{display:block;color:var(--primary-text-color,#e2e8f0);font-family:var(--paper-font-body1_-_font-family,Arial,sans-serif)}
    h2{font-size:20px;font-weight:600;line-height:1.4;margin:8px 0 14px;padding:0 8px}
    .notice{font-size:13px;line-height:1.45;padding:10px 14px;border-radius:10px;background:rgba(250,204,21,.10);color:var(--primary-text-color,#e2e8f0);margin:8px 0}
    .svg-wrap{width:100%;border-radius:30px;overflow:hidden}.systemair-svg{width:100%;height:auto;display:block}
    .filter-status{font-size:14px;font-weight:700;line-height:1.4;text-align:center;padding:8px 12px;border-radius:12px;margin-top:6px}
    .filter-alarm{background:#7f1d1d;color:#fecaca}.filter-warning{background:#78350f;color:#fde68a}.filter-unknown{background:#334155;color:#e2e8f0}
    .grid{display:grid;gap:8px;margin-bottom:16px}.two{grid-template-columns:repeat(2,minmax(0,1fr))}.three{grid-template-columns:repeat(3,minmax(0,1fr))}
    h3{font-size:16px;font-weight:600;margin:20px 8px 12px}
    button{font:inherit;min-width:0;min-height:92px;border:1px solid var(--divider-color,rgba(255,255,255,.16));border-radius:20px;background:rgba(127,127,127,.06);color:inherit;padding:12px 6px;cursor:pointer;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:6px;box-sizing:border-box}
    .large{min-height:104px;border-radius:22px}.large strong{font-size:20px}button strong{font-size:14px;font-weight:900}button small{font-size:12px;opacity:.8;line-height:1.3;white-space:normal}
    ha-icon{--mdc-icon-size:36px;color:var(--accent)}.large ha-icon{--mdc-icon-size:42px}
    button.active{border:2px solid var(--accent);background:linear-gradient(135deg,var(--tint),transparent)}
    button:focus-visible{outline:3px solid var(--primary-color,#03a9f4);outline-offset:2px}button:disabled{opacity:.45;cursor:not-allowed}
    .error{background:rgba(239,68,68,.13);color:var(--error-color,#ef4444);font-size:14px;padding:12px;border-radius:12px;margin:8px 0}.error:empty{display:none}
    .svg-wrap[data-unavailable]{opacity:.55;filter:grayscale(.8)}
    .unit-offline{display:flex;align-items:center;justify-content:center;gap:8px;background:#78350f;color:#fff7ed;border-radius:12px;padding:10px 12px;font-size:15px;font-weight:600;line-height:1.4;margin-bottom:8px}
    .unit-offline ha-icon{--mdc-icon-size:22px;color:inherit;flex:none}
    .svg-wrap[data-animation="off"] .duct-flow,.svg-wrap[data-animation="off"] .fan-blade{animation:none!important}
    @media(prefers-reduced-motion:reduce){.svg-wrap[data-animation="auto"] .duct-flow,.svg-wrap[data-animation="auto"] .fan-blade{animation:none!important}}
  `;
  class BaseCard extends HTMLElement {
    constructor() { super(); this.attachShadow({ mode: 'open' }); this._previousStates = []; }
    setConfig(config) {
      this._saved = normalize(config, this.constructor.fields, this.constructor.defaultTitle, this.constructor.supportsAnimation);
      this._snapshot = undefined;
      this._lastDevice = '';
      this._bind(this._hass ? registryFor(this._hass) : null);
    }
    get config() { return this._config; }
    set hass(value) {
      this._hass = value;
      if (!this._saved || !value) return;
      const registry = registryFor(value);
      if (registry !== this._snapshot) { this._bind(registry); return; }
      const next = Object.values(this._config.entities).map(id => value.states?.[id]);
      if (next.length !== this._previousStates.length || next.some((v, i) => v !== this._previousStates[i]) || !this._rendered) {
        this._previousStates = next;
        this._renderIfReady();
      }
    }
    get hass() { return this._hass; }
    _bind(snapshot) {
      this._snapshot = snapshot;
      const resolved = discover(this._saved, this.constructor.fields, snapshot, [], this._lastDevice);
      if (resolved.device) this._lastDevice = resolved.device;
      const was = this._resolution;
      this._resolution = resolved;
      this._config = { ...this._saved, entities: resolved.entities };
      if (was && (was.device !== resolved.device || this.constructor.fields.some(f =>
          !['sensor', 'binary_sensor'].includes(f.domain) && was.entities[f.key] !== resolved.entities[f.key]))) {
        this._drafts = {};
        this._sentDurations = {};
        this._durationRole = null;
        this._countdownSample = undefined;
        this._message = this._error = '';
      }
      if (snapshot?.pending) snapshot.pending.then(() => {
        if (snapshot === this._snapshot && this._resolution === resolved) this._bind(snapshot);
      });
      this._previousStates = Object.values(resolved.entities).map(id => this._hass?.states?.[id]);
      this._renderIfReady();
    }
    _renderIfReady() {
      if (!this._config || !this._hass) return;
      if (this._resolution?.message) {
        this._stopCountdownTimer?.();
        this._stopCoolingClock?.();
        this.shadowRoot.innerHTML = `<style>${SHARED_STYLE}</style><ha-card>${this._heading()}<div class="notice" role="status">${escape(this._resolution.message)}</div></ha-card>`;
      } else this._render();
      this._rendered = true;
    }
    _heading() { return this._config.show_title && this._config.title ? `<h2>${escape(this._config.title)}</h2>` : ''; }
    _missing() {
      const states = this._hass.states || {};
      return this.constructor.fields.filter(f => !f.optional && (!this._config.entities[f.key] || !states[this._config.entities[f.key]]));
    }
    _missingNotice() {
      const missing = this._missing();
      return missing.length ? `<div class="notice" role="status">Mangler entitetskobling: ${escape(missing.map(f => f.label).join(', '))}. Åpne kortets oppsett.</div>` : '';
    }
    getCardSize() { return 8; }
    getGridOptions() { return { columns: 12, rows: 'auto', min_columns: 6 }; }
    static getStubConfig() { return { title: this.defaultTitle, show_title: false, ...(this.supportsAnimation ? { animation: 'on' } : {}) }; }
    static async getConfigElement() {
      // HA loads form components lazily. Its built-in entities editor imports ha-form.
      if (!customElements.get('ha-form') && window.loadCardHelpers) {
        const helpers = await window.loadCardHelpers();
        const builtin = helpers.createCardElement({ type: 'entities', entities: [] });
        await builtin.constructor.getConfigElement?.();
      }
      const editor = document.createElement('vsr300-card-editor');
      editor.cardType = this;
      return editor;
    }
    static optionForm() {
      return {
        schema: [
          { name: 'show_title', default: false, selector: { boolean: {} } },
          { name: 'title', selector: { text: {} } },
          ...(this.supportsAnimation ? [{ name: 'animation', required: true, default: 'on', selector: { select: { mode: 'dropdown', options: [
            { value: 'on', label: 'På' }, { value: 'auto', label: 'Auto – følg enheten' }, { value: 'off', label: 'Av' },
          ] } } }] : []),
        ],
        computeLabel: schema => ({ title: 'Overskrift', show_title: 'Vis overskrift', animation: 'Animasjoner' })[schema.name] || schema.name,
        computeHelper: schema => schema.name === 'animation' ? 'På er standard. Auto følger enhetens valg for redusert bevegelse.' : schema.name === 'title' ? 'Vises bare når Vis overskrift er slått på.' : undefined,
      };
    }
  }

  const SVG_ACTION_STYLE = `
    .entity-hit{fill:transparent;stroke:transparent;stroke-width:3;pointer-events:none}
    [data-entity-role]{cursor:pointer;touch-action:manipulation}
    [data-entity-role]>.entity-hit{pointer-events:all}
    .systemair-svg [data-entity-role]:focus{outline:none}
    [data-entity-role]:focus-visible{outline:none}
    [data-entity-role]:focus-visible>.entity-hit{stroke:#fde047;stroke-width:5}
    @media(hover:hover){[data-entity-role]:hover>.entity-hit{fill:rgba(255,255,255,.08)}}
    .filter-status[data-entity-role]:focus-visible{outline:3px solid var(--primary-color,#03a9f4);outline-offset:2px}
  `;
  class Vsr300SvgCard extends BaseCard {
    static fields = SVG_FIELDS;
    static defaultTitle = '';
    static supportsAnimation = true;
    constructor() {
      super();
      const activate = event => {
        const target = event.composedPath().find(el => el instanceof Element && el.hasAttribute('data-entity-role'));
        if (!target || event.type === 'keydown' && !['Enter', ' '].includes(event.key)) return;
        if (event.type === 'keydown') { event.preventDefault(); if (event.repeat) return; }
        const id = this._config?.entities[target.dataset.entityRole];
        if (!id || !this._hass?.states?.[id]) return;
        this.dispatchEvent(new CustomEvent('hass-action', {
          bubbles: true, composed: true,
          detail: { config: { entity: id, tap_action: { action: 'more-info' } }, action: 'tap' },
        }));
      };
      this.shadowRoot.addEventListener('click', activate);
      this.shadowRoot.addEventListener('keydown', activate);
    }
    _entityActionAttributes(role) {
      const id = this._config?.entities[role];
      if (!id || !this._hass?.states?.[id]) return '';
      const label = SVG_FIELDS.find(field => field.key === role)?.label || role;
      return `data-entity-role="${escape(role)}" role="button" tabindex="0" aria-label="${escape('Vis detaljer og historikk: ' + label)}"`;
    }
    getCardSize() { return 11; }
    connectedCallback() { this._updateCountdown(); }
    disconnectedCallback() { this._stopCountdownTimer(); }
    _stopCountdownTimer() {
      if (this._countdownInterval !== undefined) clearInterval(this._countdownInterval);
      this._countdownInterval = undefined;
    }
    _modeTiming() { return modeTiming(this); }
    _updateCountdown() {
      if (!this._hass || !this._config) { this._stopCountdownTimer(); return; }
      const timing = this._modeTiming();
      const label = this.shadowRoot.querySelector('.mode-time');
      const progress = this.shadowRoot.querySelector('.mode-progress');
      if (label && label.textContent !== timing.text) label.textContent = timing.text;
      if (progress) progress.setAttribute('width', String(Math.round(1110 * timing.pct / 100)));
      if (this.isConnected && label && timing.running) {
        if (this._countdownInterval === undefined) this._countdownInterval = setInterval(() => this._updateCountdown(), 1000);
      } else this._stopCountdownTimer();
    }
    _unitUnavailable() {
      // No dedicated connectivity sensor. Ignore local inputs and require a
      // consensus across distinct, present SAVE entities, not just a lost probe.
      const ids = new Set(SVG_FIELDS.filter(field => !field.optional)
        .map(field => this._config.entities[field.key]).filter(id => id && this._hass.states[id]));
      return ids.size >= 2 && [...ids].every(id => this._hass.states[id].state === 'unavailable');
    }
    _diagram(unavailable = false) {
      const states = this._hass.states || {}, e = this._config.entities;
const clean = v => v === undefined || v === null || String(v).trim() === '' || v === 'unknown' || v === 'unavailable' ? '-' : v;
const num = (id, unit = '', decimals = 0) => {
  const v = number(states, id);
  return v === null ? '–' : `${v.toFixed(decimals)}${unit}`;
};
const uteT = num(e.outdoor_temperature, '°C', 1);
  const uteRh = num(e.outdoor_humidity, '% RH', 0);

  const tilluftT = num(e.supply_temperature, '°C', 1);
  const tilluftFlowValue = number(states, e.supply_flow);
const tilluftFlow = tilluftFlowValue === null ? '–' : `≈ ${tilluftFlowValue.toFixed(0)} m³/h`;
  const tilluftRpm = num(e.supply_rpm, ' rpm', 0);

  const avtrekkT = num(e.extract_temperature, '°C', 1);
  const inneRh = num(e.extract_humidity, '% RH', 0);

  const avkastFlowValue = number(states, e.extract_flow);
const avkastFlow = avkastFlowValue === null ? '–' : `≈ ${avkastFlowValue.toFixed(0)} m³/h`;
  const avtrekkRpm = num(e.extract_rpm, ' rpm', 0);

  const gjenv = num(e.recovery_output, '%', 0);
  const modeRaw = states[e.mode]?.state ?? '';
  const modeNames = {
    auto: 'Auto',
    manual_stop: 'Manuell – Stopp',
    manual_low: 'Manuell – Lav',
    manual_normal: 'Manuell – Normal',
    manual_high: 'Manuell – Høy',
    manual_unknown: 'Manuell – Ukjent',
    party: 'Party',
    boost: 'Boost',
    fireplace: 'Ildsted',
    away: 'Borte',
    holiday: 'Ferie',
    cooker_hood: 'Kjøkkenhette',
    vacuum_cleaner: 'Støvsuger',
    cdi1: 'CDI1',
    cdi2: 'CDI2',
    cdi3: 'CDI3',
    pressure_guard: 'Trykkvakt',
  };
  const modeKnown = Object.hasOwn(modeNames, modeRaw);
  const driftText = modeKnown ? modeNames[modeRaw] : 'Ukjent';

  const freeCoolingActive = states[e.free_cooling_active]?.state === 'on';

  const heatingState = states[e.heater_active]?.state;
  const ettervarmeKnown = heatingState === 'on' || heatingState === 'off';
  const ettervarmeActive = heatingState === 'on';
  const heaterTitle = ettervarmeKnown ? 'ETTERVARME' : 'VARME UKJENT';

  const triacRaw = clean(states[e.heater_output]?.state);
  const triacNum = triacRaw === '-' || String(triacRaw).trim() === '' ? NaN : Number(triacRaw);
  const ettervarmeSub = Number.isFinite(triacNum) ? `${triacNum.toFixed(0)} %` : 'Ukjent pådrag';

  let modeColor1 = '#64748b';
let modeColor2 = '#94a3b8';
const colors = { fireplace: ['#fb923c', '#facc15'], boost: ['#0ea5e9', '#22d3ee'], party: ['#a855f7', '#ec4899'], auto: ['#22c55e', '#84cc16'] };
if (colors[modeRaw]) [modeColor1, modeColor2] = colors[modeRaw];
else if (modeKnown && modeRaw.startsWith('manual_')) [modeColor1, modeColor2] = ['#38bdf8', '#0ea5e9'];
const { text: timeText, pct } = this._modeTiming();
const filterAlarm = binary(states, e.filter_alarm);
const filterWarning = binary(states, e.filter_warning);
const filterRole = filterAlarm === true ? 'filter_alarm' : filterWarning === true ? 'filter_warning' : filterAlarm === null ? 'filter_alarm' : filterWarning === null ? 'filter_warning' : 'filter_alarm';
const filterState = filterAlarm === true ? 'alarm' : filterWarning === true ? 'warning' : filterAlarm === false && filterWarning === false ? 'normal' : 'unknown';
const filterColors = { alarm: ['#7f1d1d', '#ef4444', '#fecaca'], warning: ['#78350f', '#f59e0b', '#fde68a'], unknown: ['#334155', '#94a3b8', '#e2e8f0'] };
const fc = filterColors[filterState];
const filterBadge = (x, y) => filterState === 'normal' ? '' : `<g class="filter-badge" data-status="${filterState}"><circle cx="${x}" cy="${y}" r="20" fill="${fc[1]}" stroke="#0f172a" stroke-width="3"/><text x="${x}" y="${y + 10}" text-anchor="middle" style="font:900 30px Arial;fill:#0f172a">${filterState === 'unknown' ? '?' : '!'}</text></g>`;
const heaterFill = !ettervarmeKnown ? '#854d0e' : ettervarmeActive ? '#991b1b' : '#1e293b';
  const heaterStroke = !ettervarmeKnown ? '#facc15' : ettervarmeActive ? '#f87171' : '#64748b';
  const heaterWave = !ettervarmeKnown ? '#fef08a' : ettervarmeActive ? '#fecaca' : '#cbd5e1';
  const heaterGlow = ettervarmeActive ? 'url(#heaterGlow)' : 'none';

  const normalOpacity = freeCoolingActive ? 0 : 1;
  const freeOpacity = freeCoolingActive ? 1 : 0;
  const exchangerOpacity = freeCoolingActive ? 0.18 : 1;
const action = role => this._entityActionAttributes(role);
const portRow = (role, x, y, height, content) => `<g ${action(role)}><rect class="entity-hit" x="${x}" y="${y}" width="260" height="${height}" rx="16"/>${content}</g>`;

  return `
    <div class="svg-wrap" data-animation="${unavailable ? 'off' : this._config.animation}"${unavailable ? ' data-unavailable' : ''}>
      <svg role="group" aria-label="Systemair prosessillustrasjon med klikkbare verdier" class="systemair-svg" viewBox="0 -250 1300 1255" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="panelBg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="var(--card-background-color, #ffffff)" />
            <stop offset="100%" stop-color="var(--card-background-color, #ffffff)" />
          </linearGradient>

          <linearGradient id="unitBg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#334155" />
            <stop offset="100%" stop-color="#111827" />
          </linearGradient>

          <linearGradient id="coldAir" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#1d4ed8" />
            <stop offset="100%" stop-color="#38bdf8" />
          </linearGradient>

          <linearGradient id="warmAir" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#f97316" />
            <stop offset="100%" stop-color="#facc15" />
          </linearGradient>

          <linearGradient id="supplyAir" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#16a34a" />
            <stop offset="100%" stop-color="#86efac" />
          </linearGradient>

          <linearGradient id="exhaustAir" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#64748b" />
            <stop offset="100%" stop-color="#e2e8f0" />
          </linearGradient>

          <linearGradient id="modeGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="${modeColor1}" />
            <stop offset="100%" stop-color="${modeColor2}" />
          </linearGradient>

          <filter id="glow">
            <feGaussianBlur stdDeviation="5" result="coloredBlur"/>
            <feMerge>
              <feMergeNode in="coloredBlur"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>

          <filter id="heaterGlow">
            <feGaussianBlur stdDeviation="8" result="coloredBlur"/>
            <feMerge>
              <feMergeNode in="coloredBlur"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>

          <style>
            .label {
              font-family: Arial, sans-serif;
              font-size: 44px;
              font-weight: 950;
              fill: var(--primary-text-color, #212121);
              letter-spacing: 1px;
            }
            .small {
              font-family: Arial, sans-serif;
              font-size: 42px;
              font-weight: 900;
              fill: var(--primary-text-color, #212121);
            }
            .value {
              font-family: Arial, sans-serif;
              font-size: 60px;
              font-weight: 950;
              fill: var(--primary-text-color, #212121);
            }
            .tiny {
              font-family: Arial, sans-serif;
              font-size: 33px;
              font-weight: 900;
              fill: var(--primary-text-color, #212121);
            }
            .micro {
              font-family: Arial, sans-serif;
              font-size: 32px;
              font-weight: 900;
              fill: var(--primary-text-color, #212121);
            }
            .heater-text {
              font-family: Arial, sans-serif;
              font-size: 31px;
              font-weight: 900;
              fill: var(--primary-text-color, #212121);
            }
            .heater-value { font-size: 56px; font-weight: 950; }
            .heater-value-unknown { font-size: 36px; }
            .recovery-title { font-size: 32px; letter-spacing: 0; }
            .mode-title {
              font-family: Arial, sans-serif;
              font-size: 32px;
              font-weight: 900;
              fill: var(--secondary-text-color, #727272);
            }
            .mode-value {
              font-family: Arial, sans-serif;
              font-size: 58px;
              font-weight: 950;
              fill: var(--primary-text-color, #212121);
            }
            .mode-time {
              font-family: Arial, sans-serif;
              font-size: 38px;
              font-weight: 900;
              fill: var(--primary-text-color, #212121);
            }
            /* Semantic air-port colours retain a contrasting light foreground. */
            .port-text { fill: #ffffff; }
            /* Equipment stays dark inside the theme-aware cockpit canvas. */
            .unit-text { fill: #f8fafc; }
            .duct-base {
              fill: none;
              stroke: var(--divider-color, #bdbdbd);
              stroke-width: 64;
              stroke-linecap: round;
              stroke-linejoin: round;
            }
            .duct-inner {
              fill: none;
              stroke: rgba(15,23,42,0.80);
              stroke-width: 46;
              stroke-linecap: round;
              stroke-linejoin: round;
            }
            .duct-flow {
              fill: none;
              stroke-width: 30;
              stroke-linecap: round;
              stroke-linejoin: round;
              stroke-dasharray: 44 34;
              animation: flow 1.15s linear infinite;
              filter: url(#glow);
            }
            @keyframes flow {
              to { stroke-dashoffset: -78; }
            }
            .fan-blade {
              animation: fanSpin 3s linear infinite;
            }
            @keyframes fanSpin {
              from { transform: rotate(0deg); }
              to { transform: rotate(360deg); }
            }
          </style>
        </defs>

        <rect class="canvas" x="0" y="-250" width="1300" height="1255" rx="34" fill="url(#panelBg)" />

        <rect class="unit-shell" x="365" y="-200" width="570" height="875" rx="46" fill="url(#unitBg)" stroke="#64748b" stroke-width="4" />
        <rect class="unit-inner" x="392" y="-170" width="516" height="815" rx="34" fill="rgba(15,23,42,0.64)" stroke="rgba(148,163,184,0.38)" stroke-width="2" />

        <g opacity="${normalOpacity}">
          <path class="duct-base" d="M 295 -110 L 425 -110 L 530 160" />
          <path class="duct-inner" d="M 295 -110 L 425 -110 L 530 160" />
          <path class="duct-flow" d="M 295 -110 L 425 -110 L 530 160" stroke="url(#coldAir)" />

          <path class="duct-base" d="M 530 365 L 500 430 L 440 565 L 295 565" />
          <path class="duct-inner" d="M 530 365 L 500 430 L 440 565 L 295 565" />
          <path class="duct-flow" d="M 530 365 L 500 430 L 440 565 L 295 565" stroke="url(#supplyAir)" />

          <path class="duct-base" d="M 1005 565 L 875 565 L 770 365" />
          <path class="duct-inner" d="M 1005 565 L 875 565 L 770 365" />
          <path class="duct-flow" d="M 1005 565 L 875 565 L 770 365" stroke="url(#warmAir)" />

          <path class="duct-base" d="M 770 160 L 875 -110 L 1005 -110" />
          <path class="duct-inner" d="M 770 160 L 875 -110 L 1005 -110" />
          <path class="duct-flow" d="M 770 160 L 875 -110 L 1005 -110" stroke="url(#exhaustAir)" />
        </g>

        <g opacity="${freeOpacity}">
          <path class="duct-base" d="M 295 -110 L 425 -110 L 425 565 L 295 565" />
          <path class="duct-inner" d="M 295 -110 L 425 -110 L 425 565 L 295 565" />
          <path class="duct-flow" d="M 295 -110 L 425 -110 L 425 565 L 295 565" stroke="url(#coldAir)" />

          <path class="duct-base" d="M 1005 565 L 875 565 L 875 -110 L 1005 -110" />
          <path class="duct-inner" d="M 1005 565 L 875 565 L 875 -110 L 1005 -110" />
          <path class="duct-flow" d="M 1005 565 L 875 565 L 875 -110 L 1005 -110" stroke="url(#warmAir)" />
        </g>

        <!-- Paint port panels over duct ends so values stay unobscured. -->
        <g class="air-info">
          <rect class="intake-info" x="28" y="-200" width="280" height="330" rx="28" fill="#1e40af" stroke="#93c5fd" stroke-width="4" />
          <text x="168" y="-140" text-anchor="middle" class="label port-text">INNTAK</text>
          ${portRow('outdoor_temperature', 38, -112, 112, `<text x="168" y="-45" text-anchor="middle" class="value port-text">${uteT}</text>`)}
          ${portRow('outdoor_humidity', 38, 0, 112, `<text x="168" y="70" text-anchor="middle" class="small port-text">${uteRh}</text>`)}

          <rect class="supply-info" x="28" y="255" width="280" height="420" rx="28" fill="#166534" stroke="#86efac" stroke-width="4" />
          <text x="168" y="315" text-anchor="middle" class="label port-text">TILLUFT</text>
          ${portRow('supply_temperature', 38, 332, 112, `<text x="168" y="405" text-anchor="middle" class="value port-text">${tilluftT}</text>`)}
          ${portRow('supply_flow', 38, 444, 112, `<text x="168" y="515" text-anchor="middle" class="small port-text">${tilluftFlow}</text>`)}
          ${portRow('supply_rpm', 38, 556, 112, `<text x="168" y="625" text-anchor="middle" class="small port-text supply-rpm">${tilluftRpm}</text>`)}

          <rect class="exhaust-info" x="992" y="-200" width="280" height="420" rx="28" fill="#334155" stroke="#cbd5e1" stroke-width="4" />
          <text x="1132" y="-140" text-anchor="middle" class="label port-text">AVKAST</text>
          ${portRow('extract_flow', 1002, -90, 150, `<text x="1132" y="-20" text-anchor="middle" class="small port-text">${avkastFlow}</text><text x="1132" y="27" text-anchor="middle" class="micro port-text">estimert</text>`)}
          ${portRow('extract_rpm', 1002, 85, 120, `<text x="1132" y="155" text-anchor="middle" class="small port-text extract-rpm">${avtrekkRpm}</text>`)}

          <rect class="extract-info" x="992" y="345" width="280" height="330" rx="28" fill="#9a3412" stroke="#fdba74" stroke-width="4" />
          <text x="1132" y="405" text-anchor="middle" class="label port-text">AVTREKK</text>
          ${portRow('extract_temperature', 1002, 430, 112, `<text x="1132" y="500" text-anchor="middle" class="value port-text">${avtrekkT}</text>`)}
          ${portRow('extract_humidity', 1002, 542, 112, `<text x="1132" y="615" text-anchor="middle" class="small port-text">${inneRh}</text>`)}
        </g>

        <g opacity="${exchangerOpacity}" pointer-events="${freeCoolingActive ? 'none' : 'auto'}" ${freeCoolingActive ? '' : action('recovery_output')}>
          <polygon class="exchanger-shell" points="490,135 650,85 810,135 810,370 650,420 490,370"
                   fill="rgba(88,28,135,0.56)" stroke="#d946ef" stroke-width="4" />
          <polygon class="exchanger-inner" points="505,165 650,125 795,165 795,345 650,385 505,345"
                   fill="rgba(15,23,42,0.70)" stroke="rgba(255,255,255,0.30)" stroke-width="3" />

          <line x1="575" y1="187" x2="725" y2="320" stroke="rgba(216,180,254,0.66)" stroke-width="10" stroke-linecap="round" />
          <line x1="595" y1="170" x2="745" y2="303" stroke="rgba(216,180,254,0.42)" stroke-width="7" stroke-linecap="round" />
          <line x1="555" y1="215" x2="705" y2="348" stroke="rgba(216,180,254,0.42)" stroke-width="7" stroke-linecap="round" />

          <line x1="725" y1="187" x2="575" y2="320" stroke="rgba(125,211,252,0.66)" stroke-width="10" stroke-linecap="round" />
          <line x1="705" y1="170" x2="555" y2="303" stroke="rgba(125,211,252,0.42)" stroke-width="7" stroke-linecap="round" />
          <line x1="745" y1="215" x2="595" y2="348" stroke="rgba(125,211,252,0.42)" stroke-width="7" stroke-linecap="round" />

          <rect class="entity-hit" x="490" y="110" width="320" height="280" rx="24"/>
          <text x="650" y="235" text-anchor="middle" class="label unit-text recovery-title">Vekslerpådrag</text>
          <text x="650" y="315" text-anchor="middle" class="value unit-text">${gjenv}</text>
        </g>

        <g opacity="${freeOpacity}" pointer-events="${freeCoolingActive ? 'auto' : 'none'}" ${freeCoolingActive ? action('free_cooling_active') : ''}>
          <rect x="510" y="150" width="280" height="205" rx="30" fill="rgba(12,74,110,0.88)" stroke="#38bdf8" stroke-width="5" />
          <text x="650" y="223" text-anchor="middle" class="label port-text">FRIKJØLING</text>
          <text x="650" y="285" text-anchor="middle" class="small port-text">utenom</text>
          <text x="650" y="333" text-anchor="middle" class="small port-text">veksler</text>
          <rect class="entity-hit" x="510" y="150" width="280" height="205" rx="30"/>
        </g>

        <g ${action(filterRole)}>
        <rect x="392" y="-170" width="66" height="135" rx="14" class="supply-filter" data-status="${filterState}" fill="${fc ? fc[0] : '#1e3a8a'}" stroke="${fc ? fc[1] : '#93c5fd'}" stroke-width="${fc ? 7 : 4}" />
        <line x1="407" y1="-145" x2="443" y2="-60" stroke="#bfdbfe" stroke-width="6" />
        <line x1="443" y1="-145" x2="407" y2="-60" stroke="#bfdbfe" stroke-width="6" />
        <line x1="425" y1="-150" x2="425" y2="-55" stroke="rgba(255,255,255,0.42)" stroke-width="4" />
        ${filterBadge(458, -165)}
        <rect class="entity-hit" x="380" y="-188" width="100" height="165" rx="16"/>
        </g>

        <g ${action(filterRole)}>
        <rect x="842" y="500" width="66" height="135" rx="14" class="extract-filter" data-status="${filterState}" fill="${fc ? fc[0] : '#7c2d12'}" stroke="${fc ? fc[1] : '#fdba74'}" stroke-width="${fc ? 7 : 4}" />
        <line x1="857" y1="525" x2="893" y2="610" stroke="#fed7aa" stroke-width="6" />
        <line x1="893" y1="525" x2="857" y2="610" stroke="#fed7aa" stroke-width="6" />
        <line x1="875" y1="520" x2="875" y2="615" stroke="rgba(255,255,255,0.42)" stroke-width="4" />
        ${filterBadge(908, 505)}
        <rect class="entity-hit" x="830" y="485" width="100" height="160" rx="16"/>
        </g>

        <g filter="${heaterGlow}">
          <g ${action('heater_active')}>
          <rect x="603" y="395" width="94" height="86" rx="18" fill="${heaterFill}" stroke="${heaterStroke}" stroke-width="4" />
          <path d="M621 429 C636 409, 656 449, 674 427" fill="none" stroke="${heaterWave}" stroke-width="7" stroke-linecap="round" />
          <path d="M621 457 C636 437, 656 477, 674 455" fill="none" stroke="${heaterWave}" stroke-width="7" stroke-linecap="round" />
          <text x="650" y="525" text-anchor="middle" class="heater-text unit-text">${heaterTitle}</text>
          <rect class="entity-hit" x="550" y="385" width="200" height="150" rx="18"/>
          </g>
          <g ${action('heater_output')}>
          <text x="650" y="600" text-anchor="middle" class="heater-text heater-value unit-text${Number.isFinite(triacNum) ? '' : ' heater-value-unknown'}">${ettervarmeSub}</text>
          <rect class="entity-hit" x="550" y="540" width="200" height="100" rx="18"/>
          </g>
        </g>

        <g ${action('supply_rpm')}>
        <circle cx="405" cy="565" r="60" fill="#064e3b" stroke="#86efac" stroke-width="5" />
        <circle cx="405" cy="565" r="14" fill="#dcfce7" opacity="0.9" />
        <g class="fan-blade" style="transform-origin: 405px 565px;">
          <path d="M405 565 L405 518 Q431 534 418 565 Z" fill="#86efac" opacity="0.93" />
          <path d="M405 565 L452 565 Q436 591 405 578 Z" fill="#86efac" opacity="0.93" />
          <path d="M405 565 L405 612 Q379 596 392 565 Z" fill="#86efac" opacity="0.93" />
          <path d="M405 565 L358 565 Q374 539 405 552 Z" fill="#86efac" opacity="0.93" />
        </g>
        <rect class="entity-hit" x="335" y="495" width="140" height="140" rx="60"/>
        </g>

        <g ${action('extract_rpm')}>
        <circle cx="875" cy="-110" r="60" fill="#334155" stroke="#e2e8f0" stroke-width="5" />
        <circle cx="875" cy="-110" r="14" fill="#f8fafc" opacity="0.9" />
        <g class="fan-blade" style="transform-origin: 875px -110px;">
          <path d="M875 -110 L875 -157 Q901 -141 888 -110 Z" fill="#e2e8f0" opacity="0.93" />
          <path d="M875 -110 L922 -110 Q906 -84 875 -97 Z" fill="#e2e8f0" opacity="0.93" />
          <path d="M875 -110 L875 -63 Q849 -79 862 -110 Z" fill="#e2e8f0" opacity="0.93" />
          <path d="M875 -110 L828 -110 Q844 -136 875 -123 Z" fill="#e2e8f0" opacity="0.93" />
        </g>
        <rect class="entity-hit" x="805" y="-180" width="140" height="140" rx="60"/>
        </g>

        <rect class="mode-box" x="48" y="780" width="1204" height="165" rx="36" fill="var(--card-background-color, #ffffff)" stroke="url(#modeGrad)" stroke-width="4" />
        <g ${action('mode')}>
        <rect class="entity-hit" x="70" y="800" width="660" height="112" rx="18"/>
        <text x="92" y="837" class="mode-title">AKTIV MODUS</text>
        <text x="92" y="900" class="mode-value">${driftText}</text>
        </g>
        <g ${action('countdown')}>
        <rect class="entity-hit" x="740" y="800" width="490" height="112" rx="18"/>
        <text x="760" y="900" class="mode-time">${timeText}</text>
        </g>
        <rect x="92" y="917" width="1110" height="16" rx="8" fill="var(--divider-color, #bdbdbd)" />
        <rect class="mode-progress" x="92" y="917" width="${Math.round(1110 * pct / 100)}" height="16" rx="8" fill="url(#modeGrad)" />
      </svg>
    </div>
  `;
    }
    _alarmLines(states, entities, unavailable) {
      const rows = [];
      const add = (key, label, level) => rows.push(`<div class="filter-status filter-${level}" data-alarm="${key}" ${this._entityActionAttributes(key) || 'role="status"'}><span role="status">${escape(label)}</span></div>`);
      for (const [key, label] of [['alarm_a', 'A-alarm'], ['alarm_b', 'B-alarm'], ['alarm_c', 'C-alarm']]) {
        if (!entities[key]) continue;
        const active = binary(states, entities[key]);
        if (active === true) add(key, `⚠ ${label} aktiv – kontroller aggregatets alarmliste`, 'alarm');
        else if (!unavailable && active === null) add(key, `? ${label} – status ukjent`, 'unknown');
      }
      const alarm = binary(states, entities.filter_alarm), warning = binary(states, entities.filter_warning);
      if (alarm === true) add('filter_alarm', '⚠ Filteralarm – bytt filtre', 'alarm');
      if (warning === true) add('filter_warning', '⚠ Filtervarsel – planlegg filterskift', 'warning');
      if (!unavailable && alarm !== true && warning !== true && (alarm === null || warning === null)) add('filter_unknown', '? Filterstatus ukjent', 'unknown');
      return rows.join('');
    }
    _render() {
      const states = this._hass.states || {}, e = this._config.entities;
      const unavailable = this._unitUnavailable();
      const freeUnknown = !unavailable && binary(states, e.free_cooling_active) === null;
      const notice = unavailable ? '<div class="unit-offline" role="status"><ha-icon icon="mdi:lan-disconnect" aria-hidden="true"></ha-icon>Aggregatet er utilgjengelig i Home Assistant</div>' : '';
      const focused = this.shadowRoot.activeElement, role = focused?.dataset.entityRole;
      const focusIndex = role ? Array.from(this.shadowRoot.querySelectorAll('[data-entity-role]')).filter(el => el.dataset.entityRole === role).indexOf(focused) : -1;
      this.shadowRoot.innerHTML = `<style>${SHARED_STYLE}${SVG_ACTION_STYLE}</style>${this._heading()}${notice}${this._diagram(unavailable)}
        ${this._alarmLines(states, e, unavailable)}${this._missingNotice()}
        ${freeUnknown ? '<div class="notice" role="status">Frikjølingsstatus ukjent.</div>' : ''}`;
      this._updateCountdown();
      if (focusIndex >= 0) Array.from(this.shadowRoot.querySelectorAll('[data-entity-role]')).filter(el => el.dataset.entityRole === role)[focusIndex]?.focus({ preventScroll: true });
    }
  }

  // Shared native entity controls: the integration remains the sole Modbus owner.
  const UI_STYLE = `
    :host{color-scheme:light dark;container-type:inline-size;
      --vsr-surface:var(--card-background-color,light-dark(#ffffff,#20262e));
      --vsr-field:light-dark(#f5f7f9,#29313b);--vsr-text:light-dark(#17212b,#f3f5f7);
      --vsr-secondary:light-dark(#4d5966,#bec7d0);--vsr-rule:light-dark(#d5dce3,#46515e);
      --vsr-control-border:light-dark(#7b8794,#778698);--vsr-blue:light-dark(#135bbb,#8db9ff);
      --vsr-on-blue:light-dark(#ffffff,#101a26);--vsr-blue-soft:light-dark(#e8f0fc,#233954);
      --vsr-green:light-dark(#17653b,#8adbaa);--vsr-green-soft:light-dark(#eaf5ee,#143626);
      --vsr-amber:light-dark(#8a4d00,#ffd17a);--vsr-amber-soft:light-dark(#fff3d6,#493611);
      --vsr-red:light-dark(#b4232b,#ffb4b9);--vsr-red-soft:light-dark(#ffeded,#411f26);
      --vsr-muted:light-dark(#eef1f4,#303842);color:var(--vsr-text)}
    ha-card{display:block;box-sizing:border-box;padding:16px;border:1px solid var(--vsr-rule);border-radius:16px;background:var(--vsr-surface);color:var(--vsr-text)}
    h2,h3{font-weight:600;line-height:1.4}h2{margin:0 0 14px;padding:0;font-size:20px}h3{margin:18px 0 10px;font-size:16px}
    button{background:var(--vsr-field);border:1px solid var(--vsr-control-border);border-radius:12px;color:var(--vsr-text);box-shadow:none;line-height:1.4;touch-action:manipulation}
    button strong{font-weight:600;font-size:15px}button small{color:var(--vsr-secondary);opacity:1;font-size:13px}
    ha-icon{color:var(--vsr-secondary);--mdc-icon-size:26px}.large{border-radius:12px;min-height:130px}.large ha-icon{--mdc-icon-size:30px}.large strong{font-size:20px}
    button.active,.status-button[aria-expanded=true],.setting-topic[aria-expanded=true],.duration-toggle[aria-expanded=true],.duration-choice[aria-expanded=true]{border:1px solid var(--vsr-blue);box-shadow:inset 0 0 0 1px var(--vsr-blue);background:var(--vsr-blue-soft);outline:none}
    button.active>ha-icon,button[aria-expanded=true]>ha-icon{color:var(--vsr-blue)}
    button:focus-visible,button.entity-row:focus-visible,.status-button:focus-visible,.setting-topic:focus-visible,.duration-choice:focus-visible,.duration-toggle:focus-visible,input:focus-visible,select:focus-visible{outline:3px solid var(--vsr-blue);outline-offset:2px}
    button:disabled,input:disabled,select:disabled{opacity:1;cursor:not-allowed;color:var(--vsr-secondary)}button:disabled{border-style:dashed}button:disabled>ha-icon{color:var(--vsr-secondary)}
    @media(hover:hover){button:not(:disabled):hover{box-shadow:inset 0 0 0 1px var(--vsr-control-border)}button.active:hover,button[aria-expanded=true]:hover{box-shadow:inset 0 0 0 1px var(--vsr-blue)}}
    .state-chip{display:inline-flex;align-items:center;justify-content:center;gap:4px;max-width:100%;box-sizing:border-box;padding:3px 7px;border-radius:6px;font-size:13px;font-weight:500;line-height:1.4;background:var(--vsr-muted);color:var(--vsr-secondary);overflow-wrap:anywhere}
    .state-chip ha-icon{--mdc-icon-size:15px;color:inherit}
    .state-chip[data-tone=active]{background:var(--vsr-green-soft);color:var(--vsr-green)}
    .state-chip[data-tone=attention]{background:var(--vsr-amber-soft);color:var(--vsr-amber)}
    .state-chip[data-tone=danger]{background:var(--vsr-red-soft);color:var(--vsr-red)}
    .state-chip[data-tone=selected]{background:var(--vsr-blue-soft);color:var(--vsr-blue)}
    .notice{background:var(--vsr-amber-soft);color:var(--vsr-amber);border-radius:10px;font-size:14px}
    .error,.setting-error{background:var(--vsr-red-soft);color:var(--vsr-red)}
    .setting-feedback:not(.setting-error){background:var(--vsr-blue-soft);color:var(--vsr-text)}
    .grid{gap:8px;margin-bottom:16px}.grid:last-child{margin-bottom:0}
    .status-button,.setting-topic,.duration-choice{border-color:var(--vsr-control-border);border-radius:12px;background:var(--vsr-field);box-shadow:none}
    .status-button{min-height:124px;gap:7px}.status-button .reading{font-size:17px;font-weight:500;line-height:1.35;color:var(--vsr-text);font-variant-numeric:tabular-nums}
    .status-button .reading.state-chip{font-size:14px}.status-button .reading[data-tone=active]{color:var(--vsr-green)}.status-button .reading[data-tone=attention]{color:var(--vsr-amber)}.status-button .reading[data-tone=danger]{color:var(--vsr-red)}
    .status-button .kind,.setting-sub,.reported,.draft-note,.values .source,.readout span,.duration-readonly small,.info-button .source{color:var(--vsr-secondary);font-size:13px;line-height:1.4}
    .status-button .kind.state-chip[data-tone=active]{color:var(--vsr-green)}.status-button .kind.state-chip[data-tone=attention]{color:var(--vsr-amber)}
    .status-button ha-icon,.setting-topic ha-icon,.panel-title ha-icon{--mdc-icon-size:26px}
    .summary{font-weight:600}.values,.info-table{color:var(--vsr-text)}.values td,.info-table td{border-color:var(--vsr-rule)}
    .entity-row{background:transparent;border:0;border-radius:6px;box-shadow:none}.entity-row .entity-value{font-variant-numeric:tabular-nums;font-weight:500}
    @media(hover:hover){button.entity-row:hover{background:var(--vsr-field);box-shadow:none}}
    .explanation-panel,.settings-panel{border-color:var(--vsr-rule)}.explanation-panel h3,.settings-panel h3{font-size:20px}
    .technical-data,details,.setting-control{border:1px solid var(--vsr-rule);border-radius:12px;background:var(--vsr-field)}
    .readout{border-radius:12px;background:var(--vsr-field)}.setting-reading{font-size:22px;font-weight:500;font-variant-numeric:tabular-nums}
    .setting-control label,.control-label,summary{font-weight:600}.draft-note[data-pending=true]{color:var(--vsr-blue)}
    input,select{background:var(--vsr-surface);border:1px solid var(--vsr-control-border);color:var(--vsr-text);font-size:16px;border-radius:8px}
    input[type=number],input[type=time]{font-size:20px;font-variant-numeric:tabular-nums}
    .apply,.switch-button[aria-checked=true]{background:var(--vsr-blue);border:1px solid var(--vsr-blue);color:var(--vsr-on-blue);font-weight:600}
    .apply:disabled{background:var(--vsr-field);border-color:var(--vsr-control-border);color:var(--vsr-secondary)}
    .number-entry button,.apply,.switch-button,.settings-close,.close-button,.info-button{border-radius:8px;min-height:44px}
    .settings-close ha-icon,.close-button ha-icon{--mdc-icon-size:20px}.info-button{background:transparent;border:0}
    .duration-panel{border:1px solid var(--vsr-rule);border-radius:12px;background:var(--vsr-surface)}.duration-choice{min-height:84px}.duration-choice ha-icon{--mdc-icon-size:24px}
    .setting-topic{min-height:144px}.settings-menu{gap:8px}.panel-title ha-icon{color:var(--vsr-secondary)}
    @container(max-width:380px){ha-card{padding:12px}.status-grid,.duration-mode-grid{gap:6px}.status-button,.duration-choice{padding:9px 4px}.setting-topic{min-height:144px}}
  `;
  // Settings and explanations use the same filled highlights as Control.
  // Kept separate from UI_STYLE so Control and Cockpit remain unchanged.
  const STRONG_HIGHLIGHT_STYLE = `
    :host{--vsr-on-status:light-dark(#ffffff,#101a26)}
    .status-button[aria-expanded=true],.setting-topic[aria-expanded=true]{background:var(--vsr-blue);border-color:var(--vsr-blue);color:var(--vsr-on-blue);box-shadow:none}
    .status-button[aria-expanded=true]>ha-icon,.setting-topic[aria-expanded=true]>ha-icon{color:inherit}
    .status-button[aria-expanded=true] .reading:not(.state-chip),.status-button[aria-expanded=true] .kind:not(.state-chip),.setting-topic[aria-expanded=true] .setting-reading,.setting-topic[aria-expanded=true] .setting-sub{color:var(--vsr-on-blue)}
    @media(hover:hover){.status-button[aria-expanded=true]:hover,.setting-topic[aria-expanded=true]:hover{box-shadow:inset 0 0 0 1px var(--vsr-on-blue)}}
    .state-chip[data-tone=active],.status-button .reading.state-chip[data-tone=active],.status-button .kind.state-chip[data-tone=active]{background:var(--vsr-green);color:var(--vsr-on-status)}
    .state-chip[data-tone=attention],.status-button .reading.state-chip[data-tone=attention],.status-button .kind.state-chip[data-tone=attention]{background:var(--vsr-amber);color:var(--vsr-on-status)}
    .state-chip[data-tone=danger],.status-button .reading.state-chip[data-tone=danger]{background:var(--vsr-red);color:var(--vsr-on-status)}
    .state-chip ha-icon{color:inherit}
    .status-button .reading.state-chip{display:block}
    .status-button .reading.state-chip ha-icon{--mdc-icon-size:15px;margin-right:4px;vertical-align:-3px}
    .notice{background:var(--vsr-amber);color:var(--vsr-on-status)}
    .error,.setting-error{background:var(--vsr-red);color:var(--vsr-on-status)}
    .setting-feedback:not(.setting-error){background:var(--vsr-field);border-left:4px solid var(--vsr-blue)}
  `;
  // Presentation is scoped to these three cards; Cockpit keeps its own palette.
  class StyledCard extends BaseCard {
    set hass(value) {
      // Update the palette even when HA reports identical state objects.
      // With no explicit HA preference, inherit the browser's color scheme.
      this.style.colorScheme = typeof value?.themes?.darkMode === 'boolean' ? (value.themes.darkMode ? 'dark' : 'light') : '';
      super.hass = value;
    }
    get hass() { return super.hass; }
  }
  const uiText = value => escape(value).replace(/Behovsstyring/g, 'Behovs&shy;styring').replace(/Varmefunksjon/g, 'Varme&shy;funksjon');
  class NativeSettingsCard extends StyledCard {
    constructor() {
      super();this._drafts={};this._busy=false;this._error='';this._message='';
      this.shadowRoot.addEventListener('input',event=>this._rememberDraft(event));
      this.shadowRoot.addEventListener('change',event=>this._rememberDraft(event));
      this.shadowRoot.addEventListener('submit',event=>{
        const form=event.target;if(!(form instanceof HTMLFormElement)||!form.dataset.numberForm)return;
        event.preventDefault();if(!this._busy)this._setNumber(form.dataset.numberForm);
      });
      this.shadowRoot.addEventListener('click',event=>{
        const button=event.composedPath().find(el=>el instanceof HTMLElement&&el.matches('button'));
        if(!button||button.disabled)return;
        if(button.dataset.stepRole)this._step(button.dataset.stepRole,Number(button.dataset.delta));
        else if(button.dataset.infoRole)this._moreInfo(button.dataset.infoRole);
      });
    }
    setConfig(config){this._drafts={};this._error='';this._message='';super.setConfig(config);}
    _field(role){return(this.constructor.settingFields||this.constructor.fields).find(f=>f.key===role);}
    _entity(role){return this._hass?.states?.[this._config?.entities[role]];}
    _available(role){const entity=this._entity(role);return !!entity&&!['unavailable','unknown'].includes(entity.state);}
    _display(role){
      const entity=this._entity(role),raw=knownText(entity?.state);if(raw===null)return'Ukjent';
      if(role==='regulation_mode')return REGULATION_NAMES[raw]||raw;
      if(role==='active_season')return SEASON_NAMES[raw]||raw;
      if(raw==='on')return'På';if(raw==='off')return'Av';
      if(this._hass.formatEntityState)return this._hass.formatEntityState(entity);
      return raw+(entity.attributes?.unit_of_measurement?' '+entity.attributes.unit_of_measurement:'');
    }
    _isNumberRole(role){
      return [].concat(this._field(role)?.domain).includes('number')&&this._config.entities[role]?.startsWith('number.');
    }
    _numberModel(role){
      const entity=this._entity(role),a=entity?.attributes||{},value=number(this._hass.states,this._config.entities[role]);
      const strict=raw=>raw==null||String(raw).trim()===''?null:Number.isFinite(Number(raw))?Number(raw):null;
      const min=strict(a.min),max=strict(a.max),step=strict(a.step);
      return{value,min,max,step,valid:!!this._isNumberRole(role)&&value!==null&&min!==null&&max!==null&&max>=min&&step!==null&&step>0};
    }
    _validateNumber(role,value){
      const model=this._numberModel(role);
      if(!model.valid)throw new Error('Innstillingen er ikke tilgjengelig. Kontroller entiteten i kortoppsettet.');
      if(!Number.isFinite(value)||value<model.min-1e-8||value>model.max+1e-8||Math.abs((value-model.min)/model.step-Math.round((value-model.min)/model.step))>1e-6)throw new Error('Velg en verdi innenfor grensene og trinnene som vises.');
      return value;
    }
    _rememberDraft(event){
      const input=event.target,key=input?.dataset?.draftKey;if(!key||this._busy)return;
      this._drafts[key]=input.value;
      const note=input.closest('form')?.querySelector('[data-draft-note]');if(note){note.textContent='Ikke lagret';note.dataset.pending='true';}
    }
    _step(role,delta){
      if(this._busy||![-1,1].includes(delta))return;
      const m=this._numberModel(role);if(!m.valid)return;
      const raw=Object.hasOwn(this._drafts,role)?this._drafts[role]:String(m.value),parsed=raw.trim()===''?NaN:Number(raw);
      const start=Number.isFinite(parsed)?parsed:m.value;
      this._drafts[role]=String(Number(Math.min(m.max,Math.max(m.min,start+delta*m.step)).toFixed(8)));this._renderIfReady();
    }
    _setNumber(role){
      const raw=this._drafts[role]??String(this._numberModel(role).value??'');
      this._run([[role,raw.trim()===''?NaN:Number(raw)]],role);
    }
    _command(role,value){
      const field=this._field(role),entity=this._entity(role),id=this._config.entities[role];
      if(!field||!entity||entity.state==='unavailable')throw new Error('Innstillingen er ikke tilgjengelig.');
      if(this._isNumberRole(role)){this._validateNumber(role,value);return{role,domain:'number',service:'set_value',data:{entity_id:id,value},same:Number(entity.state)===value};}
      if(field.domain==='switch'&&typeof value==='boolean'&&binary(this._hass.states,id)!==null)return{role,domain:'switch',service:value?'turn_on':'turn_off',data:{entity_id:id},same:(entity.state==='on')===value};
      if(field.domain==='select'&&typeof value==='string'&&Array.isArray(entity.attributes?.options)&&entity.attributes.options.includes(value))return{role,domain:'select',service:'select_option',data:{entity_id:id,option:value},same:entity.state===value};
      throw new Error('Velg et tilgjengelig alternativ fra listen.');
    }
    async _run(changes,draftKey){
      if(this._busy)return;
      this._error='';this._message='';this._serviceError='';let commands;
      try{commands=changes.map(([role,value])=>this._command(role,value)).filter(c=>!c.same);}catch(error){this._error=error.message;this._renderIfReady();return;}
      if(!commands.length){delete this._drafts[draftKey];this._message='Valget er allerede rapportert.';this._renderIfReady();return;}
      this._pendingFocus=this.shadowRoot.activeElement?.dataset.focusKey;this._busy=true;this._message='Sender innstilling …';this._renderIfReady();let sent=0;
      try{
        for (const command of commands) {
          if (this._config.entities[command.role] !== command.data.entity_id || !this._entity(command.role) || this._entity(command.role).state === 'unavailable') throw new Error('Entitetskobling endret.');
          await this._hass.callService(command.domain, command.service, command.data);
          sent++;
        }
        delete this._drafts[draftKey];this._message='Innstilling sendt. Verdiene viser siste rapportering.';
      }catch(error){this._message='';this._error=sent?'Bare deler av klokkeslettet ble sendt. Kontroller rapporterte verdier før nytt forsøk.':'Kunne ikke sende innstillingen. Kontroller integrasjonen og prøv igjen.';}
      finally{this._busy=false;this._renderIfReady();this._pendingFocus=undefined;}
    }
    _moreInfo(role){const id=this._config.entities[role];if(this._field(role)&&id&&this._entity(role))this.dispatchEvent(new CustomEvent('hass-action',{bubbles:true,composed:true,detail:{config:{entity:id,tap_action:{action:'more-info'}},action:'tap'}}));}
    _numberControl(role,label,options={}){
      if(!this._config.entities[role])return'';
      const m=this._numberModel(role),disabled=this._busy||!m.valid,raw=this._drafts[role]??options.value??(m.value===null?'':String(m.value)),n=raw.trim()===''?NaN:Number(raw),pending=Object.hasOwn(this._drafts,role);
      const submitLabel=options.submitLabel||'Bruk';
      const actions=options.actions??`<button class="apply" type="submit" data-focus-key="apply-${role}" ${disabled?'disabled':''}>${escape(submitLabel)}</button>`;
      return`<form class="setting-control" data-number-form="${role}"><label for="input-${role}">${escape(label||SETTING_LABELS[role]||this._field(role).label)}</label><div class="reported">Rapportert: ${escape(this._display(role))}</div><div class="number-entry"><button type="button" data-step-role="${role}" data-delta="-1" data-focus-key="minus-${role}" aria-label="Reduser ${escape(this._field(role).label)}" ${disabled||n<=m.min?'disabled':''}>−</button><input id="input-${role}" type="number" inputmode="decimal" data-draft-key="${role}" data-focus-key="input-${role}" value="${escape(raw)}" ${m.valid?`min="${m.min}" max="${m.max}" step="${m.step}"`:''} ${disabled?'disabled':''} required/><button type="button" data-step-role="${role}" data-delta="1" data-focus-key="plus-${role}" aria-label="Øk ${escape(this._field(role).label)}" ${disabled||n>=m.max?'disabled':''}>+</button></div><div class="draft-note" data-draft-note data-pending="${pending||!!options.note}">${pending?'Ikke lagret':options.note?escape(options.note):m.valid?'Velg verdi og trykk '+escape(submitLabel)+'.':'Innstillingen er ikke tilgjengelig.'}</div>${actions}</form>`;
    }
  }

  const CONTROL_MODES = [
    {action:'fireplace',role:'fireplace_duration',name:'Ildsted',unit:'min',icon:'mdi:fireplace'},
    {action:'boost',role:'boost_duration',name:'Boost',unit:'min',icon:'mdi:fan-plus'},
    {action:'party',role:'party_duration',name:'Party',unit:'t',icon:'mdi:account-group-outline'},
    {action:'away',role:'away_duration',name:'Borte',unit:'t',icon:'mdi:home-export-outline'},
    {action:'holiday',role:'holiday_duration',name:'Ferie',unit:'d',icon:'mdi:bag-suitcase-outline'},
  ];
  class Vsr300ControlCard extends NativeSettingsCard {
    static fields = CONTROL_FIELDS;
    static defaultTitle = '';
    static settingFields = CONTROL_FIELDS.filter(field=>field.key.endsWith('_duration'));
    connectedCallback(){this._updateCountdown();}
    disconnectedCallback(){this._stopCountdownTimer();}
    setConfig(config){this._sentDurations={};this._countdownSample=undefined;super.setConfig(config);}
    _stopCountdownTimer(){if(this._countdownInterval!==undefined)clearInterval(this._countdownInterval);this._countdownInterval=undefined;}
    _modeTiming(){return modeTiming(this);}
    _updateCountdown(){
      if(!this._hass||!this._config){this._stopCountdownTimer();return;}
      const timing=this._modeTiming(),nodes=this.shadowRoot.querySelectorAll('[data-control-countdown]');
      for(const node of nodes)if(node.textContent!==timing.text)node.textContent=timing.text;
      if(this.isConnected&&nodes.length&&timing.running){
        if(this._countdownInterval===undefined)this._countdownInterval=setInterval(()=>this._updateCountdown(),1000);
      }else this._stopCountdownTimer();
    }
    _sentDuration(role){
      const sent=this._sentDurations?.[role];if(!sent)return;
      const entity=this._entity(role),value=number(this._hass.states,this._config.entities[role]);
      if(sent.entityId!==this._config.entities[role]||entity!==sent.observed&&(value===sent.value||value!==null&&value!==sent.observedValue)){
        delete this._sentDurations[role];return;
      }
      return sent;
    }
    _durationInput(role){return this._drafts[role]??String(this._sentDuration(role)?.value??this._numberModel(role).value??'');}
    _step(role,delta){
      const sent=this._sentDuration(role);
      if(sent&&!this._busy&&!Object.hasOwn(this._drafts,role))this._drafts[role]=String(sent.value);
      super._step(role,delta);
    }
    _moreInfo(role){
      if(role!=='countdown')return super._moreInfo(role);
      const id=this._config.entities.countdown;
      if(id&&this._hass.states[id])this.dispatchEvent(new CustomEvent('hass-action',{bubbles:true,composed:true,detail:{config:{entity:id,tap_action:{action:'more-info'}},action:'tap'}}));
    }
    constructor() {
      super();this._durationRole=null;
      this.shadowRoot.addEventListener('click',event=>{
        const button=event.composedPath().find(el=>el instanceof HTMLElement&&el.matches('button'));
        if(!button||button.disabled)return;
        if(button.dataset.modeChoice){
          const mode=CONTROL_MODES.find(mode=>mode.action===button.dataset.modeChoice);if(!mode||this._busy)return;
          this._durationRole=this._durationRole===mode.role?null:mode.role;
          this._message='';this._error='';this._serviceError='';this._renderIfReady();
        }else if(button.hasAttribute('data-duration-close')){
          if(this._busy)return;
          const mode=CONTROL_MODES.find(mode=>mode.role===this._durationRole);this._durationRole=null;this._renderIfReady();
          this.shadowRoot.querySelector(`[data-mode-choice="${mode?.action}"]`)?.focus({preventScroll:true});
        }else if(button.dataset.saveStart)this._commitDuration(button.dataset.saveStart,true);
        else if(button.dataset.action)this._activate(button.dataset.action);
      });
    }
    _available(role) {
      const entity=this._hass.states[this._config.entities[role]];
      // HA buttons legitimately report unknown before their first press.
      return !!entity&&entity.state!=='unavailable';
    }
    _modeCommand(action){
      if(!['auto','manual','low','normal','high','fireplace','boost','party','away','holiday'].includes(action))throw new Error('Ukjent modusvalg.');
      const option={manual:'Manual',fireplace:'Fireplace'}[action],role=option?'mode_select':action+'_button';
      if(!this._available(role))throw new Error('Modusbetjeningen er ikke tilgjengelig. Kontroller entitetskoblingen og integrasjonen.');
      return{role,domain:option?'select':'button',service:option?'select_option':'press',data:{entity_id:this._config.entities[role],...(option?{option}:{})}};
    }
    _button(action,name,label,icon,active,large=false){
      const timed=CONTROL_MODES.find(mode=>mode.action===action),expanded=timed?.role===this._durationRole;
      const enabled=!this._busy&&(timed||this._available(['manual','fireplace'].includes(action)?'mode_select':action+'_button'));
      const speed=['low','normal','high'].includes(action);
      const remaining=timed&&active;
      return`<button type="button" ${timed?`data-mode-choice="${action}" aria-expanded="${expanded}" aria-controls="duration-settings"`:`data-action="${action}" aria-pressed="${active}"`} data-focus-key="mode-${action}" class="${large?'large ':''}${active?'active ':''}${expanded?'mode-open':''}" ${enabled?'':'disabled'} title="${escape(timed?'Åpne varighet og startvalg for '+name:enabled?name:name+' – betjening utilgjengelig')}"><ha-icon icon="${icon}" aria-hidden="true"></ha-icon><strong>${name}</strong>${active?`<span class="state-chip" data-tone="${speed?'selected':'active'}"><ha-icon icon="mdi:check" aria-hidden="true"></ha-icon>${speed?'Valgt':'Aktiv'}</span>`:''}<small ${remaining?'data-control-countdown':''}>${escape(remaining?this._modeTiming().text:label)}</small>${timed?`<span class="mode-disclosure"><ha-icon icon="${expanded?'mdi:chevron-up':'mdi:chevron-down'}" aria-hidden="true"></ha-icon><span class="visually-hidden">${expanded?'Lukk':'Åpne'} valg</span></span>`:''}</button>`;
    }
    _duration(role,unit){const sent=this._sentDuration(role),v=sent?.value??number(this._hass.states,this._config.entities[role]);return v===null||v<0?'Varighet ukjent':`${v} ${unit}${sent?' · sendt':''}`;}
    _render(){
      const focus=this.shadowRoot.activeElement?.dataset.focusKey||this._pendingFocus;
      const states=this._hass.states,e=this._config.entities,mode=state(states,e.mode),source=state(states,e.auto_source),speed=state(states,e.manual_speed);
      const modeKnown=Object.hasOwn(MODE_NAMES,mode),manual=typeof mode==='string'&&mode.startsWith('manual_');
      const autoLabel=!modeKnown?'Modus ukjent':mode!=='auto'?'Ikke aktiv':AUTO_NAMES[source]||'Styrekilde ukjent';
      const speedName={Low:'Lav',Normal:'Normal',High:'Høy',Stop:'Stopp'}[speed]||'Ukjent';
      const showManual=manual||state(states,e.mode_select)==='Manual';
      this.shadowRoot.innerHTML=`<style>${SHARED_STYLE}${SETTINGS_STYLE}${UI_STYLE}${DURATION_STYLE}</style><ha-card>${this._heading()}${this._missingNotice()}
        <div class="grid two">${this._button('auto','Auto',autoLabel,'mdi:fan-auto',mode==='auto',true)}${this._button('manual','Manuell','Manuell · '+speedName,'mdi:hand-back-right-outline',manual,true)}</div>
        ${showManual?`<h3>Manuell viftehastighet</h3><div class="grid three">${this._button('low','Lav','Manuell','mdi:fan-speed-1',speed==='Low')}${this._button('normal','Normal','Manuell','mdi:fan-speed-2',speed==='Normal')}${this._button('high','Høy','Manuell','mdi:fan-speed-3',speed==='High')}</div>`:''}
        <h3>Tidsstyrte og spesialmoduser</h3><div class="grid three">${CONTROL_MODES.map(item=>this._button(item.action,item.name,this._duration(item.role,item.unit),item.icon,mode===item.action)).join('')}</div>
        <div class="error" role="alert"></div><div class="setting-feedback" role="status">${escape(this._message)}</div><div class="setting-feedback setting-error" role="alert">${escape(this._error)}</div>
        ${this._durationRole?this._durationPanel():''}</ha-card>`;
      if(this._serviceError)this.shadowRoot.querySelector('.error').textContent=this._serviceError;
      if(focus)Array.from(this.shadowRoot.querySelectorAll('[data-focus-key]')).find(el=>el.dataset.focusKey===focus)?.focus({preventScroll:true});
      this._updateCountdown();
    }
    getCardSize(){return this._durationRole?13:8;}
    _durationPanel(){
      const mode=CONTROL_MODES.find(mode=>mode.role===this._durationRole);if(!mode)return'';
      const {role,name,action}=mode,editable=this._numberModel(role).valid;
      const active=state(this._hass.states,this._config.entities.mode)===action;
      const remaining=active?`<div class="readout"><span>Gjenstående tid</span><button type="button" class="info-button" data-info-role="countdown" data-focus-key="info-countdown" ${this._entity('countdown')?'':'disabled'}><strong data-control-countdown>${escape(this._modeTiming().text)}</strong></button><small>Beregnet mellom HA-avlesningene.${this._config.entities.countdown?'':' Velg Rapportert resttid i kortets entitetskoblinger, med samme kilde som Cockpit.'}</small></div>`:'';
      let startAvailable=false;try{this._modeCommand(action);startAvailable=true;}catch{}
      const close=`<button type="button" class="settings-close" data-duration-close data-focus-key="duration-close" ${this._busy?'disabled':''}><ha-icon icon="mdi:close" aria-hidden="true"></ha-icon>Lukk</button>`;
      let content;
      if(editable){
        const actions=`<div class="duration-actions"><button class="apply duration-save" type="submit" data-focus-key="apply-${role}" ${this._busy?'disabled':''}>Lagre</button><button class="apply duration-start" type="button" data-save-start="${role}" data-focus-key="save-start-${role}" ${this._busy||!startAvailable?'disabled':''}>Lagre og start</button>${close}</div>`;
        const sent=this._sentDuration(role);
        content=this._numberControl(role,name+' ('+({min:'minutter',t:'timer',d:'døgn'})[mode.unit]+')',{submitLabel:'Lagre',actions,...(sent?{value:String(sent.value),note:`Sendt ${sent.value} ${mode.unit}. Venter på bekreftet varighet fra HA.`}:{})});
      }else{
        const explanation=role==='fireplace_duration'&&!this._isNumberRole(role)?'Kontroller Peis – varighet i Systemair Modbus 2.1.0.':!this._config.entities[role]?'Varighet mangler. Kontroller entitetskoblingene i kortoppsettet.':'Varigheten kan ikke redigeres nå. Kontroller entitetens verdi og grenser.';
        content=`<div class="readout duration-readonly"><span>Rapportert varighet</span><button type="button" class="info-button" data-info-role="${role}" data-focus-key="info-${role}" ${this._entity(role)?'':'disabled'}>${escape(this._display(role))}</button><small>${explanation} Start bruker varigheten som allerede ligger i aggregatet.</small></div><div class="duration-actions"><button class="apply duration-start" type="button" data-action="${action}" data-focus-key="start-${role}" ${this._busy||!startAvailable?'disabled':''}>Start</button>${close}</div>`;
      }
      return`<section id="duration-settings" class="settings-panel duration-panel" aria-labelledby="duration-title"><div class="panel-title"><ha-icon icon="${mode.icon}" aria-hidden="true"></ha-icon><h3 id="duration-title">${name} · varighet og start</h3></div>${remaining}${content}${startAvailable?'':'<p class="duration-help">Start er utilgjengelig. Kontroller modusentiteten i kortets oppsett.</p>'}</section>`;
    }
    _setNumber(role){this._commitDuration(role,false);}
    async _commitDuration(role,start){
      if(this._busy||role!==this._durationRole)return;
      const mode=CONTROL_MODES.find(mode=>mode.role===role);if(!mode||!this._isNumberRole(role))return;
      this._error='';this._message='';this._serviceError='';let duration,activation;
      try{
        const raw=this._durationInput(role);
        duration=this._command(role,raw.trim()===''?NaN:Number(raw));
        if(this._sentDuration(role))duration.same=false;
        if(start)activation=this._modeCommand(mode.action);
      }catch(error){this._error=error.message;this._renderIfReady();return;}
      if(start&&!window.confirm(`Starte ${mode.name}-modus med varighet ${duration.data.value} ${mode.unit}?`))return;
      if(!start&&duration.same){delete this._drafts[role];this._message='Varigheten er allerede rapportert.';this._renderIfReady();return;}
      const durationId=this._config.entities[role],observed=this._entity(role),observedValue=number(this._hass.states,durationId);
      this._pendingFocus=this.shadowRoot.activeElement?.dataset.focusKey;this._busy=true;
      this._message=start?'Lagrer varighet og sender startkommando …':'Lagrer varighet …';this._renderIfReady();let saved=duration.same;
      try{
        if(!duration.same)await this._hass.callService(duration.domain,duration.service,duration.data);
        saved=true;
        if(!duration.same&&this._config.entities[role]===durationId)this._sentDurations[role]={entityId:durationId,value:duration.data.value,observed,observedValue};
        if(this._config.entities[role]===durationId)delete this._drafts[role];
        if(start){
          const current=this._modeCommand(mode.action);
          if(this._config.entities[role]!==durationId||current.data.entity_id!==activation.data.entity_id)throw new Error('Entitetskobling endret.');
          await this._hass.callService(activation.domain,activation.service,activation.data);
        }
        delete this._drafts[role];
        this._message=start?'Startkommando sendt. Aktiv modus og resttid følger HA.':'Varighet sendt.';
      }catch(error){
        this._message='';
        this._error=start&&saved?'Varigheten er sendt eller allerede rapportert, men modusen kunne ikke startes. Kontroller status før nytt forsøk.':start?'Kunne ikke lagre varigheten. Ingen startkommando ble sendt.':'Kunne ikke lagre varigheten. Kontroller integrasjonen og prøv igjen.';
      }finally{this._busy=false;this._renderIfReady();this._pendingFocus=undefined;}
    }
    async _activate(action){
      if(this._busy)return;
      let command;try{command=this._modeCommand(action);}catch(error){this._error=error.message;this._renderIfReady();return;}
      const mode=CONTROL_MODES.find(mode=>mode.action===action);
      if(mode&&!window.confirm(`Starte ${mode.name}-modus?`))return;
      this._busy=true;this._serviceError='';this._error='';this._message='';this._renderIfReady();
      try{await this._hass.callService(command.domain,command.service,command.data);}
      catch(error){this._serviceError='Kunne ikke endre modus. Kontroller integrasjonens status i Home Assistant.';console.warn('VSR300: service call failed',error);}
      finally{this._busy=false;this._renderIfReady();}
    }
  }

  const explanationField = (key, extra = {}) => ({ ...[...SVG_FIELDS, ...CONTROL_FIELDS].find(f => f.key === key), ...extra });
  const EXPLANATION_FIELDS = [
    ...['supply_flow', 'extract_flow', 'supply_temperature', 'extract_temperature', 'free_cooling_active', 'heater_active', 'heater_output', 'mode', 'auto_source'].map(key => explanationField(key)),
    FIELD('free_cooling_enabled', 'Frikjøling – tillatt', 'switch', 'free_cooling'),
    FIELD('eco_enabled', 'ECO – aktivert', 'switch', 'eco_mode'),
    FIELD('eco_active', 'ECO – rapportert aktiv', 'binary_sensor', 'eco_mode_active'),
    FIELD('cooker_hood_active', 'Kjøkkenhette – rapportert aktiv', 'binary_sensor', 'cooker_hood_active'),
    ...['supply_rpm', 'extract_rpm', 'outdoor_temperature'].map(key => explanationField(key, { optional: true })),
    FIELD('free_cooling_state', 'Frikjøling – rapportert tilstand (valgfri)', 'sensor', 'reg_free_cooling_state', { optional: true }),
    FIELD('free_cooling_reliable', 'Frikjøling – temperaturer pålitelige (valgfri)', 'binary_sensor', 'free_cooling_reliable_temperatures', { optional: true }),
    FIELD('outdoor_max_24h', 'Utetemperatur – maks siste 24t (valgfri)', 'sensor', '', { optional: true }),
    FIELD('free_cooling_day_min', 'Frikjøling – daggrense (°C, valgfri)', 'number', 'free_cooling_daytime_min_temp', { optional: true }),
    FIELD('free_cooling_night_high', 'Frikjøling – natt høy (°C, valgfri)', 'number', 'free_cooling_night_high_limit', { optional: true }),
    FIELD('free_cooling_night_low', 'Frikjøling – natt lav (°C, valgfri)', 'number', 'free_cooling_night_low_limit', { optional: true }),
    FIELD('free_cooling_room_cancel', 'Frikjøling – rom avbryt (°C, valgfri)', 'number', 'free_cooling_room_cancel_temp', { optional: true }),
    FIELD('cooling_start_hour', 'Frikjøling – start time (valgfri)', 'number', 'free_cooling_start_time_h', { optional: true }),
    FIELD('cooling_start_minute', 'Frikjøling – start minutt (valgfri)', 'number', 'free_cooling_start_time_m', { optional: true }),
    FIELD('cooling_end_hour', 'Frikjøling – slutt time (valgfri)', 'number', 'free_cooling_end_time_h', { optional: true }),
    FIELD('cooling_end_minute', 'Frikjøling – slutt minutt (valgfri)', 'number', 'free_cooling_end_time_m', { optional: true }),
    FIELD('supply_setpoint', 'Tilluftsettpunkt (valgfri)', 'number', 'supply_air_setpoint', { optional: true }),
    FIELD('eco_offset', 'ECO – senking av ettervarmegrense (valgfri)', 'number', 'eco_heat_offset', { optional: true }),
    FIELD('overheat_temperature', 'Overheat-temperatur (valgfri)', 'sensor', 'reg_overheat_temperature', { optional: true }),
    FIELD('air_quality', 'Rapportert luftkvalitetsnivå (valgfri)', 'sensor', 'iaq_level_text', { optional: true }),
    FIELD('regulation_mode', 'Reguleringstype', 'sensor', 'regulation_mode_text', { optional: true }),
    FIELD('active_season', 'Behovsstyring – sesong', 'sensor', 'active_season', { optional: true }),
    explanationField('recovery_output', { optional: true }),
    FIELD('recovery_efficiency', 'Beregnet temperaturvirkningsgrad', 'sensor', 'heat_recovery_efficiency', { optional: true }),
    FIELD('exhaust_temperature', 'Beregnet avkasttemperatur', 'sensor', 'calculated_exhaust_temperature', { optional: true }),
    FIELD('legacy_triac', 'Eldre TRIAC-råsignal (IR14381)', 'sensor', 'reg_triac_control_signal', { optional: true }),
    FIELD('legacy_eco', 'Eldre ECO-status (IR2506)', 'binary_sensor', 'eco_function_active', { optional: true }),
    FIELD('pressure_guard_active', 'Trykkvakt – rapportert funksjon', 'binary_sensor', 'pressure_guard_active', { optional: true }),
  ];
  const EXPLANATION_TOPICS = [
  {
    "key": "balance",
    "name": "Balanse",
    "title": "Balanse",
    "icon": "mdi:scale-balance",
    "text": "**Balanse** sammenligner integrasjonens estimerte tilluft- og avtrekksmengde.\n\nLuftmengdene beregnes fra vifteoutput og nominell modellkapasitet (368 m³/h for referansemodellen VSR300). De er **ikke fysisk målte luftmengder**.\n\n**Positiv verdi** betyr at estimert tilluftmengde er større enn estimert avtrekksmengde.\n\n**Negativ verdi** betyr at estimert avtrekksmengde er større enn estimert tilluftmengde.\n\n**Nær null** betyr at estimatene er like. Det bekrefter ikke fysisk balansert ventilasjon eller et bestemt trykk i huset.\n\nVifteinnstillinger og aktiv modus påvirker vifteoutput og dermed disse estimatene. Filtermotstand, kanaltrykk og lekkasjer kan påvirke faktisk luftmengde uten at estimatene beskriver dette.",
    "roles": [
      "supply_flow",
      "extract_flow",
      "supply_rpm",
      "extract_rpm"
    ]
  },
  {
    "key": "free_cooling",
    "name": "Frikjøling",
    "title": "Frikjøling",
    "icon": "mdi:weather-windy",
    "text": "**Frikjøling** bruker kjøligere uteluft til å kjøle boligen. Rapportert aktivitet og diagnostikk kommer fra integrasjonen. **Kandidatvurderingen beregnes i dette kortet** og er ikke aggregatets interne beslutning eller en startkommando.\n\n**Aktiv** betyr at integrasjonen rapporterer frikjøling aktiv nå. Denne avlesningen har prioritet. **Av** betyr at frikjøling ikke er tillatt. Rapportert Dagfase, deaktivert tilstand eller upålitelige temperaturer har prioritet foran kandidatvurderingen når disse valgfrie kildene er valgt.\n\nNår frikjøling er tillatt, men rapporteres inaktiv, vurderes følgende i rekkefølge:\n\n- **Dag ikke OK:** Maks utetemperatur siste 24 timer er lavere enn daggrensen.\n- **For varmt:** Utetemperaturen er over øvre nattgrense.\n- **For kaldt:** Utetemperaturen er under nedre nattgrense.\n- **Rom kaldt:** Avtrekkstemperaturen er på eller under avbrytgrensen.\n- **Venter tid:** Temperaturvilkårene er oppfylt, men tidspunktet er utenfor tidsvinduet.\n- **Kandidat:** Alle disse lokale vilkårene er oppfylt. Det garanterer ikke at aggregatet starter; andre interne vilkår kan finnes.\n\nAlle nødvendige temperaturer, grenser og fire tidsverdier må være tilgjengelige. Ellers vises **Ukjent · Mangler datagrunnlag**, med årsaken nedenfor. Ingen temperaturer eller tidsgrenser gjettes.\n\nTidsvinduet bruker Home Assistants tidssone. Denne må samsvare med aggregatets klokke. Startminuttet inngår, sluttminuttet inngår ikke. Et vindu kan krysse midnatt. Lik start og slutt gir et tomt tidsvindu.\n\n**Maks siste 24 timer** kommer fra en separat HA-statistikksensor basert på integrasjonens utetemperatur. Kortet henter ingen døgnhistorikk og oppretter ingen sensorer. Denne rullerende verdien er ikke dokumentert som identisk med aggregatets interne dagvurdering.\n\n**Huslast** viser et termisk effektestimat fra temperaturer og estimert luftmengde. Når frikjøling rapporteres aktiv og Huslast er positiv, merkes verdien W kjøl. Dette er ikke en fysisk måling av kjøleeffekt.",
    "roles": [
      "free_cooling_active",
      "free_cooling_enabled",
      "free_cooling_state",
      "free_cooling_reliable",
      "outdoor_temperature",
      "outdoor_max_24h",
      "free_cooling_day_min",
      "free_cooling_night_high",
      "free_cooling_night_low",
      "free_cooling_room_cancel",
      "cooling_start_hour",
      "cooling_start_minute",
      "cooling_end_hour",
      "cooling_end_minute"
    ]
  },
  {
    "key": "eco",
    "name": "ECO",
    "title": "ECO",
    "icon": "mdi:leaf",
    "text": "**ECO** vises med to uavhengige avlesninger fra aggregatet.\n\n- **På / Av** er ECO-valget fra bryteren: om funksjonen er aktivert.\n- **Aktiv / Inaktiv** er aggregatets rapporterte ECO-status (IR2521).\n- **Valg ukjent / Status ukjent** betyr at den aktuelle avlesningen mangler\n  eller er utilgjengelig.\n\n**På · Inaktiv** betyr at ECO er aktivert, mens aggregatet rapporterer\nfunksjonen inaktiv ved avlesningen. **På · Aktiv** betyr at begge er på.\nHvis valget og statusen avviker, vises de hver for seg uten å korrigere verdiene.\n\nGrønn kant markerer rapportert aktiv ECO-status. Grå kant betyr\nrapportert inaktiv status. Gul kant betyr ukjent aktiv-status.\n\nAktiv-statusen er en firmwarebeslutning. Den dokumenterer ikke alene hvor\nmange watt som spares, eller at TRIAC-pådraget begrenses i dette øyeblikket.\nKortet utleder heller ingen egen ECO-status fra frikjølingssignalet.\n\nDet eldre signalet IR2506 kan vurderes som separat diagnostikk. Det brukes ikke til å beregne denne statusvisningen.\n\n**ECO – senking av ettervarmegrense** angir hvor mange grader temperaturgrensen for bruk av ettervarme senkes når ECO-funksjonen er aktiv. Formålet er å redusere bruken av varmeelementet. Dette er en temperaturforskjell, ikke prosent eller watt.\n\nEt forenklet eksempel ved tilluftsregulering: Med temperatursettpunkt 20 °C og ECO-senking 5 °C blir ettervarmegrensen omtrent 15 °C. Dette er en forklaring av prinsippet, ikke en beregnet, faktisk regulatorgrense for ditt aggregat. Andre innstillinger og aktive funksjoner kan påvirke driften.\n\nVarmegjenvinneren kan fortsatt levere varmere luft. Eksemplet betyr derfor ikke at tilluften skal være 15 °C. Rapportert ECO-aktivitet og faktisk ettervarmepådrag må leses hver for seg. Innstillingen endres under Temperatur og ECO i Innstillinger-kortet.",
    "roles": [
      "eco_enabled",
      "eco_active",
      "eco_offset",
      "heater_output",
      "supply_setpoint"
    ],
    "technicalRoles": [
      "legacy_eco"
    ]
  },
  {
    "key": "hood",
    "name": "Hette",
    "title": "Hette",
    "icon": "mdi:fan",
    "text": "**Hette** viser om kjøkkenhettefunksjonen i aggregatet er aktiv.\n\n**Av** betyr at kjøkkenhetteinngangen ikke påvirker ventilasjonen akkurat nå.  \n**Aktiv** betyr at aggregatet har registrert kjøkkenhettefunksjon/ekstern inngang og kan kompensere med endret luftmengde.\n\nTypiske effekter:\n- endret tilluft-/avtrekksbalanse\n- høyere viftehastighet\n- midlertidig overstyring av normal drift\n- mulig avvik mellom valgt og rapportert driftsmodus",
    "roles": [
      "cooker_hood_active",
      "supply_flow",
      "extract_flow",
      "supply_rpm",
      "extract_rpm"
    ]
  },
  {
    "key": "heater",
    "name": "Ettervarme",
    "title": "Ettervarme",
    "icon": "mdi:radiator",
    "text": "**Ettervarme** er det elektriske varmeelementet på tilluftssiden.\n\nVarmestatus og pådrag vises separat:\n\n- **Aktiv farge** betyr at aggregatet rapporterer varmefunksjonen aktiv.\n- **Inaktiv farge** betyr at aggregatet rapporterer varmefunksjonen inaktiv.\n- **Gul markering / Ukjent** betyr at varmestatusen mangler eller er utilgjengelig.\n- **Prosenttallet** er rapportert TRIAC-pådrag. Manglende pådrag vises som ukjent.\n\n**0 %** betyr null rapportert TRIAC-pådrag ved avlesningen. Prosenttallet\nbrukes ikke alene til å avgjøre om varmefunksjonen er aktiv. Et pådrag over\nnull er et utgangssignal, ikke en måling av elektrisk effekt i W.\n\nStatusknappens farge kommer fra `{{heater_active}}`\n(IR3103). Prosenttallet kommer fra `{{heater_output}}`\n(IR2149). Hvis signalene avviker, vises de hver for seg.\n\nEttervarme bestemmes ikke av én enkelt sensor. Den styres av aggregatets\ntemperaturregulering og kan påvirkes av tilluftstemperatur, tilluftssettpunkt,\nutetemperatur, avtrekk-/romtemperatur, reguleringsmodus, aktiv sesong, ECO,\nfrikjøling og spesialmoduser.",
    "roles": [
      "heater_active",
      "heater_output",
      "overheat_temperature",
      "supply_temperature",
      "supply_setpoint",
      "eco_active",
      "regulation_mode"
    ],
    "technicalRoles": [
      "legacy_triac"
    ]
  },
  {
    "key": "house_load",
    "name": "Huslast",
    "title": "Huslast",
    "icon": "mdi:home-thermometer-outline",
    "text": "**Huslast** er et estimat beregnet i kortet av termisk effekt fra temperaturforskjellen mellom avtrekk og tilluft og estimert tilluftmengde.\n\nFormelen er:\n\n`0,335 × tilluft m³/h × (avtrekkstemperatur − tilluftstemperatur)`\n\nLuftmengden er beregnet av integrasjonen, ikke fysisk målt. Resultatet er derfor et effektestimat i W. Det inkluderer ikke ekstra varmebehov fra eventuell infiltrasjon ved ubalanse.\n\n**Positiv verdi** betyr at tilluften er kaldere enn avtrekk/rom.  \nI normal drift betyr det varmebehov/ventilasjonsvarmetap.  \nVed frikjøling betyr det ønsket kjøleeffekt mot huset.\n\n**Negativ verdi** betyr at tilluften er varmere enn avtrekk/rom.  \nDa tilfører ventilasjonen varme til huset.\n\nKortet beregner denne verdien fra integrasjonens luftmengde og temperaturer. Det opprettes ingen HA-sensor, og beregningen bruker ikke den elektriske effektmåleren.",
    "roles": [
      "supply_flow",
      "supply_temperature",
      "extract_temperature",
      "free_cooling_active"
    ]
  },
  {
    "key": "auto",
    "name": "Auto-styring",
    "title": "Auto-styring",
    "icon": "mdi:fan-auto",
    "text": "**Auto-styring** viser aggregatets rapporterte styrekilde når rapportert\ndriftsmodus er Auto. Kilden kommer fra IR1062.\n\n- **Styres av ukeprogram**: aggregatet rapporterer ukeprogram som styrekilde.\n- **Behovsstyring**: aggregatet rapporterer behovsstyring som styrekilde.\n- **Ekstern styring**: aggregatet rapporterer ekstern styring som styrekilde.\n- **Konfigurasjonsfeil**: aggregatet rapporterer denne statusen som Auto-kilde.\n- **Styrekilde ukjent**: driftsmodusen er Auto, men kildeverdien mangler,\n  er utilgjengelig eller ikke gjenkjennes.\n- **Ikke aktiv**: aggregatet rapporterer en annen driftsmodus enn Auto.\n- **Modus ukjent**: avlesningen av driftsmodus mangler eller er utilgjengelig.\n\nStyrekilden beskriver hvem som styrer Auto. Den er ingen avlesning av aktivt\nviftenivå eller fysisk luftmengde. Luftkvalitetsnivået Economy/Good/Improve\noversettes derfor ikke til Lav/Normal/Høy. Kortet beregner heller ikke\nviftenivå fra luftmengdegrenser.\n\nRapportert driftsmodus, manuelle innstillinger, vifteoutput og RPM må\nvurderes som forskjellige signaler. Integrasjonens luftmengder er estimater\nbasert på vifteoutput og modellkapasitet.\n\n**Behovsstyring – sesong** er integrasjonens rapporterte Sommer / Vinter-status. Systemair beskriver sesongstatusen under behovsstyring, med egne sommer- og vintersettpunkt for relativ luftfuktighet. Vinter viser hvilken sesonginnstilling behovsstyringen rapporterer; det er ikke en melding om at ettervarmen er aktiv, eller en årstid kortet beregner fra dato eller utetemperatur. Verdien kan fortsatt vises når en annen styrekilde eller driftsmodus er aktiv.\n\nSystemairs dokumentasjon har også tilstanden «Identifiserer». Integrasjon v1.3.0 oversetter bare Sommer og Vinter; andre verdier blir Ukjent. Kortet gjetter ikke sesong eller årsaken til en ukjent verdi.",
    "roles": [
      "auto_source",
      "mode",
      "air_quality",
      "supply_rpm",
      "extract_rpm",
      "supply_flow",
      "extract_flow",
      "active_season"
    ]
  },
  {
    "key": "temperature",
    "name": "Temperatur",
    "title": "Temperaturstyring",
    "icon": "mdi:thermometer",
    "text": "**Temperaturstyring** beskriver hvilken temperatur aggregatet regulerer etter. Dette er et annet valg enn Manuell / Auto for viftestyringen.\n\n- **Tilluftsregulering**: aggregatet forsøker å holde valgt temperatur på luften som blåses inn i huset.\n- **Romregulering**: aggregatet regulerer etter en egen romføler. Romregulering krever denne føleren; avtrekksføleren blir ikke automatisk en romføler.\n- **Avtrekksregulering**: aggregatet regulerer etter temperaturen på luften som trekkes ut av huset.\n\nVed rom- og avtrekksregulering tilpasses tilluftstemperaturen innenfor aggregatets konfigurerte grenser. Settpunktsentiteten heter tilluftsettpunkt i integrasjonen; den må vurderes sammen med rapportert reguleringsmåte. Kortet oppretter ingen ny regulator eller romsensor.\n\nReguleringsmåten er en avlesning i integrasjon v1.3.0. Endring gjøres på aggregatets betjeningspanel. Temperatursettpunkt og ECO-valg finnes i Innstillinger-kortet.\n\nECO, frikjøling og spesialmoduser kan påvirke driften. En forskjell mellom settpunkt og temperatur avslører ikke alene årsaken. Verdiene er siste tilgjengelige HA-avlesninger og trenger ikke være fra samme Modbus-uttak.",
    "roles": [
      "supply_setpoint",
      "regulation_mode",
      "supply_temperature",
      "extract_temperature",
      "outdoor_temperature",
      "heater_active",
      "heater_output",
      "eco_active",
      "free_cooling_active"
    ]
  },
  {
    "key": "recovery",
    "name": "Veksler",
    "title": "Veksler og varmegjenvinning",
    "icon": "mdi:swap-horizontal",
    "text": "**Vekslerpådrag** er styresignalet til varmegjenvinneren. 100 % pådrag betyr ikke at all varmen gjenvinnes.\n\n**Temperaturvirkningsgrad** er andelen av temperaturforskjellen mellom avtrekk og uteluft som tilluften har tatt igjen. Integrasjonen beregner (tilluft − ute) / (avtrekk − ute) × 100 %. Den viser ukjent når avtrekket er høyst 0,5 °C varmere enn uteluften, eller resultatet er utenfor 0–100 %.\n\n**Avkasttemperatur** er beregnet som avtrekk + ute − tilluft. Det forutsetter like luftmassestrømmer. Luftmengdene under er estimater og kan ikke bekrefte fysisk balanse.\n\nTilluften måles etter ettervarmen. Ved oppvarming kan virkningsgraden derfor se for høy ut og avkasttemperaturen for lav.",
    "roles": [
      "recovery_output",
      "recovery_efficiency",
      "exhaust_temperature",
      "outdoor_temperature",
      "supply_temperature",
      "extract_temperature",
      "heater_output",
      "heater_active",
      "free_cooling_active",
      "supply_flow",
      "extract_flow"
    ]
  },
  {
    "key": "pressure_guard",
    "name": "Trykkvakt",
    "title": "Trykkvakt",
    "icon": "mdi:gauge",
    "text": "**Trykkvakt** er en valgfri, separat funksjon i SAVE. Den er ikke det samme som sentralstøvsugermodus.\n\nVis emnet bare når funksjonen er relevant for installasjonen. At entiteten finnes og viser av, bekrefter ikke at en fysisk trykkvakt er montert eller tilkoblet.\n\nIntegrasjonens binære status bygger på rapportert trykkvaktfunksjon. Den er ikke en trykkmåling i Pa. Vifteverdier og modus vises som separate observasjoner.",
    "roles": [
      "pressure_guard_active",
      "mode",
      "supply_rpm",
      "extract_rpm",
      "supply_flow",
      "extract_flow"
    ]
  },
  {
    "key": "vacuum",
    "name": "Sentralstøvsuger",
    "title": "Sentralstøvsuger",
    "icon": "mdi:vacuum",
    "text": "**Sentralstøvsuger** er en valgfri funksjon som bare bør vises når den er i bruk i installasjonen.\n\nKortet viser om rapportert driftsmodus er støvsugermodus. Det er ikke en direkte avlesning av strømforbruk eller fysisk drift i en støvsuger.\n\nEn annen kjent driftsmodus vises som ikke rapportert aktiv; den bekrefter ikke om utstyret er tilkoblet. Trykkvakt er en separat inngangsfunksjon. RPM og luftmengdeestimater beholdes som egne signaler.",
    "roles": [
      "mode",
      "supply_rpm",
      "extract_rpm",
      "supply_flow",
      "extract_flow"
    ]
  }
];
  const EXTRA_TOPIC_OPTIONS = { temperature: ['show_temperature', 'Vis temperaturstyring', true], recovery: ['show_recovery', 'Vis veksler', true], pressure_guard: ['show_pressure_guard', 'Trykkvakt er i bruk – vis emne', false], vacuum: ['show_vacuum', 'Sentralstøvsuger er i bruk – vis emne', false] };
  const REGULATION_NAMES = { supply_air: 'Tilluftsregulering', room: 'Romregulering', exhaust: 'Avtrekksregulering' };
  const SEASON_NAMES = { summer: 'Sommer', winter: 'Vinter' };
  const knownText = raw => raw == null || String(raw).trim() === '' || ['unknown','unavailable'].includes(String(raw).toLowerCase()) ? null : String(raw);
  const EXPLANATION_STYLE = `
    :host{container-type:inline-size}
    ha-card{display:block;background:var(--card-background-color,#1c1c1c);color:var(--primary-text-color,#e2e8f0);border-radius:20px;padding:16px}
    .status-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
    .status-button{min-height:112px;padding:10px 6px;gap:6px;border-radius:18px;overflow-wrap:anywhere}
    .status-button strong{font-size:14px}.status-button .reading{font-size:16px;font-weight:850;line-height:1.3}.status-button .kind{font-size:12px;line-height:1.3;color:var(--secondary-text-color,#9b9b9b)}
    .status-button ha-icon{--mdc-icon-size:28px}.explanation-panel{margin-top:20px;border-top:1px solid var(--divider-color,#636363);padding-top:16px;font-size:15px;line-height:1.55}
    .assessment{display:flex;align-items:flex-start;gap:10px;padding:12px;border-radius:10px;color:var(--vsr-text);background:var(--vsr-muted);border-left:4px solid var(--quality-color,var(--vsr-secondary))}
    .assessment ha-icon{--mdc-icon-size:22px;color:var(--quality-color,var(--vsr-secondary));flex:none}
    [data-quality=active]{--quality-color:var(--vsr-green)}
    [data-quality=attention]{--quality-color:var(--vsr-amber)}
    .status-button[data-quality]{position:relative}
    .status-button[data-quality]::after{content:'';position:absolute;right:8px;top:8px;width:10px;height:10px;border-radius:50%;background:var(--quality-color,var(--vsr-secondary));box-shadow:0 0 0 2px var(--vsr-field)}
    .status-button[data-topic=recovery] .reading{font-size:15px}
    .status-button[data-topic=recovery] .kind{max-width:100%;font-size:13px;line-height:1.3}
    .explanation-panel[hidden]{display:none}.explanation-panel h3{margin:0 0 8px;font-size:20px}.summary{font-weight:700;margin:0 0 12px}.explanation-panel p{margin:0 0 14px}.explanation-panel ul{padding-left:22px;margin:0 0 14px}
    code{font-size:.9em;overflow-wrap:anywhere}.values{width:100%;border-collapse:collapse;table-layout:fixed;margin:12px 0 16px}.values td{padding:0;border-bottom:1px solid var(--divider-color,#636363);vertical-align:top;overflow-wrap:anywhere}.values .source{display:block;font-weight:400;font-size:12px;color:var(--secondary-text-color,#9b9b9b)}
    .entity-row{display:grid;grid-template-columns:minmax(0,58fr) minmax(0,42fr);align-items:start;gap:8px;width:100%;min-height:44px;box-sizing:border-box;margin:0;padding:8px 4px;border:0;border-radius:6px;background:transparent;color:inherit;font:inherit;line-height:inherit;text-align:left;cursor:default}
    .entity-row>span{min-width:0;overflow-wrap:anywhere}button.entity-row{cursor:pointer;touch-action:manipulation}button.entity-row:focus-visible{outline:3px solid var(--primary-color,#03a9f4);outline-offset:-3px}
    @media(hover:hover){button.entity-row:hover{background:rgba(127,127,127,.10)}}
    .technical-data{border:1px solid var(--divider-color,#636363);border-radius:14px;padding:0 12px;margin:16px 0}.technical-data summary{cursor:pointer;min-height:44px;box-sizing:border-box;padding:12px 0;font-weight:650}.technical-data p{margin-top:12px}
    .close-row{display:flex;justify-content:flex-end}.close-button{min-height:44px;flex-direction:row;padding:8px 16px;gap:8px;border-radius:12px}.close-button ha-icon{--mdc-icon-size:20px}
    @media(max-width:380px){ha-card{padding:12px}.status-grid{gap:6px}.status-button{padding:8px 4px}}
  `;
  // This deliberately supports only the static paragraphs, lists, bold and code
  // used by the reviewed source card. Escape first; never execute source YAML/JS.
  function explanationHtml(text) {
    const inline = value => escape(value).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    const result = []; let paragraph = [], items = [];
    const flush = () => {
      if (paragraph.length) result.push(`<p>${inline(paragraph.join(' '))}</p>`);
      if (items.length) result.push(`<ul>${items.map(item => `<li>${inline(item)}</li>`).join('')}</ul>`);
      paragraph = []; items = [];
    };
    for (const raw of text.split('\n')) {
      const line = raw.trim();
      if (!line) { flush(); continue; }
      if (line.startsWith('- ')) {
        if (paragraph.length) { result.push(`<p>${inline(paragraph.join(' '))}</p>`); paragraph = []; }
        items.push(line.slice(2));
      } else if (items.length) items[items.length - 1] += ' ' + line;
      else paragraph.push(line);
    }
    flush(); return result.join('');
  }

  class Vsr300ExplanationsCard extends StyledCard {
    static fields = EXPLANATION_FIELDS;
    static defaultTitle = 'Status og forklaringer';
    connectedCallback() { this._renderIfReady(); }
    disconnectedCallback() { this._stopCoolingClock(); }
    set hass(value) {
      const zoneChanged = this._hass?.config?.time_zone !== value?.config?.time_zone;
      super.hass = value;
      if (zoneChanged) this._renderIfReady();
    }
    get hass() { return super.hass; }
    _stopCoolingClock() {
      if (this._coolingTimer !== undefined) clearTimeout(this._coolingTimer);
      this._coolingTimer = undefined;
    }
    _scheduleCoolingClock(calculated) {
      this._stopCoolingClock();
      if (!this.isConnected || !calculated) return;
      // Only a local minute-boundary refresh. No history query or service call.
      this._coolingTimer = setTimeout(() => {
        this._coolingTimer = undefined;
        this._renderIfReady();
      }, 60000 - Date.now() % 60000 + 20);
    }
    constructor() {
      super(); this._selected = null; this._technicalOpen = {};
      this.shadowRoot.addEventListener('click', event => {
        const button = event.composedPath().find(el => el instanceof HTMLElement && el.matches('button[data-topic],button[data-close],button[data-entity-role]'));
        if (!button) return;
        if (button.dataset.entityRole) {
          const role = button.dataset.entityRole, id = this._config?.entities[role];
          if (EXPLANATION_FIELDS.some(field => field.key === role) && id && this._hass?.states?.[id]) {
            this.dispatchEvent(new CustomEvent('hass-action', {
              bubbles: true, composed: true,
              detail: { config: { entity: id, tap_action: { action: 'more-info' } }, action: 'tap' },
            }));
          }
          return;
        }
        const closing = button.hasAttribute('data-close'), previous = this._selected;
        if (closing) this._selected = null;
        else if (EXPLANATION_TOPICS.some(topic => topic.key === button.dataset.topic)) this._selected = previous === button.dataset.topic ? null : button.dataset.topic;
        this._renderIfReady();
        if (closing && previous) this.shadowRoot.querySelector(`button[data-topic="${previous}"]`)?.focus({ preventScroll: true });
      });
    }
    setConfig(config) {
      if (!config || typeof config !== 'object' || Array.isArray(config)) throw new Error('Kortoppsettet må være et objekt.');
      if (config?.show_sources != null && typeof config.show_sources !== 'boolean') throw new Error('Vis datakilder må være på eller av.');
      if (config.entities != null && (typeof config.entities !== 'object' || Array.isArray(config.entities))) throw new Error('entities må inneholde entitetskoblingene.');
      const tolerance = config?.balance_tolerance ?? 15;
      if (typeof tolerance !== 'number' || !Number.isFinite(tolerance) || tolerance < 0) throw new Error('Balansegrensen må være et tall fra 0 og oppover.');
      const visibility = {};
      for (const [key, , initial] of Object.values(EXTRA_TOPIC_OPTIONS)) {
        if (config[key] != null && typeof config[key] !== 'boolean') throw new Error('Emnevalg må være på eller av.');
        visibility[key] = config[key] ?? initial;
      }
      super.setConfig({ ...config, ...visibility, show_title: config?.show_title ?? true, show_sources: config?.show_sources ?? false, balance_tolerance: tolerance });
    }
    static getStubConfig() { return { ...super.getStubConfig(), show_title: true, show_sources: false, balance_tolerance: 15, ...Object.fromEntries(Object.values(EXTRA_TOPIC_OPTIONS).map(([key, , initial]) => [key, initial])) }; }
    static optionForm() {
      const form = super.optionForm(), label = form.computeLabel;
      form.schema.find(field => field.name === 'show_title').default = true;
      form.schema.splice(2, 0, { name: 'show_sources', default: false, selector: { boolean: {} } }, { name: 'balance_tolerance', default: 15, selector: { number: { min: 0, mode: 'box', unit_of_measurement: 'm³/h' } } });
      form.schema.splice(4, 0, ...Object.values(EXTRA_TOPIC_OPTIONS).map(([name, , initial]) => ({ name, default: initial, selector: { boolean: {} } })));
      form.computeLabel = field => ({ show_sources: 'Vis entitets-ID-er i forklaringene', balance_tolerance: 'Grense for markering av estimert ubalanse', ...Object.fromEntries(Object.values(EXTRA_TOPIC_OPTIONS).map(([key, text]) => [key, text])) })[field.name] || label(field);
      return form;
    }
    _visibleTopics() { return EXPLANATION_TOPICS.filter(topic => !EXTRA_TOPIC_OPTIONS[topic.key] || this._config[EXTRA_TOPIC_OPTIONS[topic.key][0]]); }
    getCardSize() { return this._selected ? 18 : 11; }
    _raw(role) {
      const value = state(this._hass.states, this._config.entities[role]);
      return value == null || String(value).trim() === '' || ['unknown', 'unavailable'].includes(value) ? undefined : String(value);
    }
    _quantity(role, kind) {
      const id = this._config.entities[role], value = number(this._hass.states, id);
      if (value === null) return null;
      const unit = this._hass.states[id]?.attributes?.unit_of_measurement;
      if (kind === 'flow') {
        if (value < 0) return null;
        return !unit || ['m³/h', 'm3/h'].includes(unit) ? value : unit === 'l/s' ? value * 3.6 : null;
      }
      if (kind === 'temperature') return !unit || unit === '°C' ? value : unit === '°F' ? (value - 32) * 5 / 9 : null;
      return value;
    }
    _freeCoolingCandidate(now = Date.now()) {
      const unknown = detail => ({ label: 'Ukjent', tone: 'attention', kind: 'Mangler datagrunnlag', detail });
      const temperatureRoles = ['outdoor_max_24h', 'free_cooling_day_min', 'outdoor_temperature', 'free_cooling_night_high', 'free_cooling_night_low', 'extract_temperature', 'free_cooling_room_cancel'];
      const temperatures = Object.fromEntries(temperatureRoles.map(role => {
        const value = this._quantity(role, 'temperature');
        return [role, value === null ? null : Number(value.toFixed(6))];
      }));
      const timeRoles = ['cooling_start_hour', 'cooling_start_minute', 'cooling_end_hour', 'cooling_end_minute'];
      const times = Object.fromEntries(timeRoles.map(role => [role, number(this._hass.states, this._config.entities[role])]));
      const missing = [...temperatureRoles.filter(role => temperatures[role] === null), ...timeRoles.filter(role => !Number.isInteger(times[role]) || times[role] < 0 || times[role] > (role.endsWith('hour') ? 23 : 59))];
      if (missing.length) return unknown('Mangler gyldige verdier: ' + missing.map(role => EXPLANATION_FIELDS.find(field => field.key === role).label.replace(/\s*\(valgfri\)/g, '')).join(', ') + '.');
      if (this._hass.states[this._config.entities.outdoor_max_24h]?.attributes?.source_value_valid === false) return unknown('Døgnmaks-sensoren rapporterer ugyldig kildeverdi.');
      if (temperatures.free_cooling_night_low > temperatures.free_cooling_night_high) return unknown('Nedre nattgrense er høyere enn øvre nattgrense.');
      const zone = this._hass.config?.time_zone;
      if (!zone || !Number.isFinite(now)) return unknown('Home Assistants tidssone eller tidspunkt er ikke tilgjengelig.');
      let minute;
      try {
        const parts = new Intl.DateTimeFormat('en-GB', { timeZone: zone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(now));
        minute = Number(parts.find(part => part.type === 'hour').value) * 60 + Number(parts.find(part => part.type === 'minute').value);
      } catch { return unknown('Home Assistants tidssone kunne ikke brukes.'); }
      const start = times.cooling_start_hour * 60 + times.cooling_start_minute, end = times.cooling_end_hour * 60 + times.cooling_end_minute;
      const inWindow = start <= end ? minute >= start && minute < end : minute >= start || minute < end;
      const t = temperatures;
      const label = t.outdoor_max_24h < t.free_cooling_day_min ? 'Dag ikke OK'
        : t.outdoor_temperature > t.free_cooling_night_high ? 'For varmt'
        : t.outdoor_temperature < t.free_cooling_night_low ? 'For kaldt'
        : t.extract_temperature <= t.free_cooling_room_cancel ? 'Rom kaldt'
        : !inWindow ? 'Venter tid' : 'Kandidat';
      return { label, tone: 'neutral', kind: 'Beregnet i kortet' };
    }
    _freeCooling() {
      const e = this._config.entities, s = this._hass.states;
      const active = binary(s, e.free_cooling_active), enabled = binary(s, e.free_cooling_enabled);
      if (active === true) return { label: 'Aktiv', tone: 'active', kind: 'Rapportert' };
      if (enabled === false) return { label: active === null ? 'Av · status ukjent' : 'Av', tone: active === null ? 'attention' : 'neutral', kind: 'Rapportert' };
      if (active === null) return { label: 'Status ukjent', tone: 'attention', kind: 'Mangler avlesning' };
      if (enabled === null) return { label: 'Valg ukjent', tone: 'attention', kind: 'Mangler avlesning' };
      const diagnostic = this._raw('free_cooling_state');
      if (['disabled', '0'].includes(diagnostic)) return { label: 'Tilstand: av', tone: 'neutral', kind: 'Rapportert diagnostikk' };
      if (['daytime', '2'].includes(diagnostic)) return { label: 'Dagfase', tone: 'neutral', kind: 'Rapportert diagnostikk' };
      if (['temperatures_not_reliable', '3'].includes(diagnostic) || binary(s, e.free_cooling_reliable) === false) return { label: 'Temperaturer usikre', tone: 'attention', kind: 'Rapportert diagnostikk' };
      return this._freeCoolingCandidate();
    }
    _efficiency() {
      const id = this._config.entities.recovery_efficiency, states = this._hass.states;
      const value = number(states, id);
      return id !== this._config.entities.recovery_output && states[id]?.attributes?.unit_of_measurement === '%'
        && value !== null && value >= 0 && value <= 100 ? value : null;
    }
    _recoveryStatus(supply, extract, unbalanced) {
      const e = this._config.entities, states = this._hass.states;
      const output = number(states, e.recovery_output);
      const efficiency = this._efficiency();
      const exhaust = this._quantity('exhaust_temperature', 'temperature');
      const validEfficiency = efficiency !== null;
      const problem = !e.recovery_output ? 'Velg entitet' : !states[e.recovery_output] ? 'Entitet ikke funnet' : output === null ? 'Pådrag ukjent' : null;
      const label = problem || `${output.toFixed(0)} % pådrag`;
      const kind = validEfficiency ? `${efficiency.toFixed(1).replace('.', ',')} % virkningsgrad` : 'Virkningsgrad ukjent';

      // Treat any evidence of heating conservatively. A missing/null attribute
      // must never count as an explicit false or a zero-percent output.
      const attributes = [e.recovery_efficiency, e.exhaust_temperature].map(id => states[id]?.attributes);
      const heater = number(states, e.heater_output);
      const active = binary(states, e.heater_active);
      const heating = active === true || heater > 0 || attributes.some(a =>
        a?.reheater_active === true || a?.reheater_output_percent > 0);
      const confirmedOff = active === false && heater === 0 && attributes.every(a =>
        a?.reheater_active === false && a?.reheater_output_percent === 0);
      const warnings = [];
      if (heating) warnings.push('Ettervarme aktiv – virkningsgraden kan være for høy og beregnet avkasttemperatur for lav.');
      if (unbalanced) warnings.push('Ubalanserte luftmengder – forskjellen i estimerte luftmengder gjør beregningene mer usikre.');
      const missingTemperature = ['outdoor_temperature', 'extract_temperature', 'supply_temperature']
        .some(role => this._quantity(role, 'temperature') === null);
      const incomplete = !!problem || !validEfficiency || exhaust === null || missingTemperature
        || !(supply > 0 && extract > 0) || e.supply_flow === e.extract_flow
        || (!heating && !confirmedOff);
      if (incomplete) warnings.push('Utilstrekkelig datagrunnlag for å vurdere begge beregningene.');
      const quality = heating || unbalanced ? 'attention' : incomplete ? 'unknown' : 'active';
      return {
        label, kind, tone: problem ? 'attention' : 'neutral', quality,
        assessment: warnings.join(' ') || 'Gunstige beregningsforhold – ingen rapportert ettervarme og tilnærmet like estimerte luftmengder.',
      };
    }
    _statuses() {
      const e = this._config.entities, s = this._hass.states;
      const supply = this._quantity('supply_flow', 'flow'), extract = this._quantity('extract_flow', 'flow');
      const supplyT = this._quantity('supply_temperature', 'temperature'), extractT = this._quantity('extract_temperature', 'temperature');
      const difference = supply === null || extract === null ? null : Math.round(supply - extract);
      const unbalanced = difference !== null && difference !== 0 && Math.abs(difference) >= this._config.balance_tolerance;
      const load = supply === null || supplyT === null || extractT === null ? null : 0.335 * supply * (extractT - supplyT);
      const cooling = binary(s, e.free_cooling_active), eco = binary(s, e.eco_active), enabled = binary(s, e.eco_enabled), hood = binary(s, e.cooker_hood_active), heat = binary(s, e.heater_active);
      const heater = number(s, e.heater_output);
      const mode = this._raw('mode'), source = this._raw('auto_source');
      const loadLabel = load === null ? 'Ukjent' : Math.round(Math.abs(load)) === 0 ? '≈ 0 W' : load < 0 ? `≈ ${Math.abs(load).toFixed(0)} W varme` : `≈ ${load.toFixed(0)} W${cooling === true ? ' kjøl' : cooling === false ? ' tap' : ''}`;
      return {
        balance: { label: difference === null ? 'Ukjent' : `≈ ${difference > 0 ? '+' : ''}${difference} m³/h`, tone: difference === null ? 'attention' : 'neutral', detailTone: unbalanced ? 'attention' : null, kind: unbalanced ? 'Estimat · ulik luftmengde' : 'Estimat' },
        free_cooling: this._freeCooling(),
        eco: { label: `${enabled === null ? 'Valg ukjent' : enabled ? 'På' : 'Av'} · ${eco === null ? 'status ukjent' : eco ? 'Aktiv' : 'Inaktiv'}`, tone: eco === null || enabled === null ? 'attention' : eco ? 'active' : 'neutral', kind: 'Rapportert' },
        hood: { label: hood === null ? 'Ukjent' : hood ? 'Aktiv' : 'Av', tone: hood === null ? 'attention' : hood ? 'active' : 'neutral', kind: 'Rapportert' },
        heater: { label: heater === null ? 'Pådrag ukjent' : `${heat === null ? 'Ukjent · ' : ''}${heater.toFixed(0)} %`, tone: heater === null || heat === null ? 'attention' : 'neutral', detailTone: heat === null ? 'attention' : heat ? 'active' : null, kind: heat === null ? 'Varmestatus ukjent' : heat ? 'Varmefunksjon aktiv' : 'Varmefunksjon inaktiv' },
        house_load: { label: loadLabel, tone: load === null ? 'attention' : 'neutral', kind: 'Beregnet i kortet' },
        auto: { label: !Object.hasOwn(MODE_NAMES, mode) ? 'Modus ukjent' : mode !== 'auto' ? 'Ikke aktiv' : AUTO_NAMES[source] || 'Styrekilde ukjent', tone: !Object.hasOwn(MODE_NAMES, mode) || mode === 'auto' && !Object.hasOwn(AUTO_NAMES, source) ? 'attention' : mode === 'auto' && source === 'configuration_fault' ? 'danger' : 'neutral', kind: 'Rapportert styrekilde' },
        temperature: { label: this._raw('supply_setpoint') ? this._value('supply_setpoint') : 'Settpunkt ukjent', tone: this._raw('supply_setpoint') ? 'neutral' : 'attention', detailTone: this._raw('regulation_mode') ? null : 'attention', kind: ({supply_air:'Tilluft',room:'Rom',exhaust:'Avtrekk'})[this._raw('regulation_mode')] || 'Regulering ukjent' },
        recovery: this._recoveryStatus(supply, extract, unbalanced),
        pressure_guard: { label: binary(s, e.pressure_guard_active) === null ? 'Ukjent' : binary(s, e.pressure_guard_active) ? 'Aktiv' : 'Inaktiv', tone: binary(s, e.pressure_guard_active) === null ? 'attention' : binary(s, e.pressure_guard_active) ? 'active' : 'neutral', kind: 'Rapportert funksjon' },
        vacuum: { label: !Object.hasOwn(MODE_NAMES, mode) ? 'Modus ukjent' : mode === 'vacuum_cleaner' ? 'Aktiv' : 'Ikke rapportert aktiv', tone: !Object.hasOwn(MODE_NAMES, mode) ? 'attention' : mode === 'vacuum_cleaner' ? 'active' : 'neutral', kind: 'Rapportert modus' },
      };
    }
    _value(role) {
      const id = this._config.entities[role], entity = this._hass.states[id];
      if (!this._raw(role)) return 'Ukjent';
      if (role === 'exhaust_temperature' && this._quantity(role, 'temperature') === null) return 'Ukjent';
      if (entity.state === 'on') return 'På';
      if (entity.state === 'off') return 'Av';
      if (role === 'recovery_efficiency' && this._efficiency() === null) return 'Ukjent';
      if (role === 'regulation_mode') return REGULATION_NAMES[entity.state] || entity.state;
      if (role === 'active_season') return SEASON_NAMES[entity.state] || entity.state;
      if (this._hass.formatEntityState) return this._hass.formatEntityState(entity);
      return `${entity.state}${entity.attributes?.unit_of_measurement ? ' ' + entity.attributes.unit_of_measurement : ''}`;
    }
    _entityRows(roles) {
      const rows = roles.filter(role => this._config.entities[role]).map(role => {
        const field = EXPLANATION_FIELDS.find(item => item.key === role), id = this._config.entities[role];
        const content = `<span class="entity-label">${escape(field.label).replace('temperaturvirkningsgrad','temperatur&shy;virkningsgrad')}${this._config.show_sources ? `<code class="source">${escape(id)}</code>` : ''}</span><span class="entity-value">${escape(this._value(role))}</span>`;
        const row = this._hass.states[id]
          ? `<button class="entity-row" type="button" data-entity-role="${escape(role)}" aria-label="${escape('Vis detaljer og historikk: ' + field.label)}">${content}</button>`
          : `<div class="entity-row">${content}</div>`;
        return `<tr><td colspan="2">${row}</td></tr>`;
      }).join('');
      return rows ? `<table class="values" aria-label="Relevante verdier"><tbody>${rows}</tbody></table>` : '';
    }
    _closeButton() { return '<div class="close-row"><button class="close-button" data-close type="button"><ha-icon icon="mdi:close" aria-hidden="true"></ha-icon>Lukk</button></div>'; }
    _details(topic, status) {
      const text = topic.text.replace(/\{\{([a-z0-9_]+)\}\}/g, (_, role) => EXPLANATION_FIELDS.find(field => field.key === role)?.label || 'Beregnet i kortet');
      const technical = this._entityRows(topic.technicalRoles || []);
      if (topic.key === 'recovery') {
        const required = ['recovery_output', 'recovery_efficiency', 'exhaust_temperature'];
        const missing = required.filter(role => !this._hass.states[this._config.entities[role]])
          .map(role => EXPLANATION_FIELDS.find(field => field.key === role).label);
        const same = this._config.entities.recovery_output && this._config.entities.recovery_output === this._config.entities.recovery_efficiency;
        const icon = { active: 'check-circle-outline', attention: 'alert-outline', unknown: 'help-circle-outline' }[status.quality];
        return `<h3 id="explanation-title">${escape(topic.title)}</h3>
          <div class="assessment" role="status" data-quality="${status.quality}"><ha-icon icon="mdi:${icon}" aria-hidden="true"></ha-icon>${escape(status.assessment)}</div>
          ${missing.length ? `<div class="notice">Kontroller under Entitetskoblinger: ${escape(missing.join(', '))}.</div>` : ''}
          ${same ? '<div class="notice">Velg forskjellige sensorer for pådrag og beregnet virkningsgrad.</div>' : ''}
          ${this._entityRows(topic.roles)}${explanationHtml(text)}${this._closeButton()}`;
      }
      const dataHint = status.detail ? `<div class="notice" role="status">${escape(status.detail)}</div>` : '';
      return `<h3 id="explanation-title">${escape(topic.title)}</h3><p class="summary">${escape(status.label)} · ${escape(status.kind)}</p>${dataHint}${explanationHtml(text)}${this._entityRows(topic.roles)}${technical ? `<details class="technical-data" data-technical-topic="${topic.key}" ${this._technicalOpen[topic.key] ? 'open' : ''}><summary>Teknisk grunnlag</summary><p>Separate eldre signaler for sammenligning. De erstatter ikke statusen over.</p>${technical}</details>` : ''}${this._closeButton()}`;
    }
    _render() {
      const focused = this.shadowRoot.activeElement, focus = focused?.dataset.topic, focusRole = focused?.dataset.entityRole;
      const focusClose = focused?.hasAttribute('data-close'), statuses = this._statuses();
      const oldDetails = this.shadowRoot.querySelector('details[data-technical-topic]');
      if (oldDetails) this._technicalOpen[oldDetails.dataset.technicalTopic] = oldDetails.open;
      const topics = this._visibleTopics(), topic = topics.find(item => item.key === this._selected);
      if (!topic) this._selected = null;
      this.shadowRoot.innerHTML = `<style>${SHARED_STYLE}${EXPLANATION_STYLE}${UI_STYLE}${STRONG_HIGHLIGHT_STYLE}</style><ha-card>${this._heading()}${this._missingNotice()}<div class="status-grid">${topics.map(item => {
        const status = statuses[item.key];
        const marked = status.tone && status.tone !== 'neutral';
        const marker = status.tone === 'active' ? 'mdi:check' : status.tone === 'danger' ? 'mdi:alert-circle-outline' : 'mdi:information-outline';
        return `<button class="status-button" type="button" data-topic="${item.key}" ${status.quality ? `data-quality="${status.quality}" aria-description="${escape(status.assessment)}"` : ''} aria-expanded="${this._selected === item.key}" aria-controls="explanation-panel"><ha-icon icon="${item.icon}" aria-hidden="true"></ha-icon><strong>${escape(item.name)}</strong><span class="reading${marked ? ' state-chip' : ''}" data-tone="${status.tone || 'neutral'}">${marked ? `<ha-icon icon="${marker}" aria-hidden="true"></ha-icon>` : ''}${uiText(status.label)}</span><span class="kind${status.detailTone ? ' state-chip' : ''}" ${status.detailTone ? `data-tone="${status.detailTone}"` : ''}>${uiText(status.kind)}</span></button>`;
      }).join('')}</div><section id="explanation-panel" class="explanation-panel" aria-labelledby="explanation-title" ${topic ? '' : 'hidden'}>${topic ? this._details(topic, statuses[topic.key]) : ''}</section></ha-card>`;
      if (focus) this.shadowRoot.querySelector(`button[data-topic="${focus}"]`)?.focus({ preventScroll: true });
      else if (focusRole) this.shadowRoot.querySelector(`button[data-entity-role="${focusRole}"]`)?.focus({ preventScroll: true });
      else if (focusClose) this.shadowRoot.querySelector('button[data-close]')?.focus({ preventScroll: true });
      else if (focused?.tagName === 'SUMMARY') this.shadowRoot.querySelector('details summary')?.focus({ preventScroll: true });
      this._scheduleCoolingClock(statuses.free_cooling.kind === 'Beregnet i kortet');
    }
  }

  const settingsField = (role, extra = {}) => ({ ...EXPLANATION_FIELDS.find(field => field.key === role), optional: true, ...extra });
  const SETTINGS_FIELDS = [
    ...['supply_setpoint','eco_enabled','eco_offset','regulation_mode','free_cooling_enabled','free_cooling_active','free_cooling_day_min','free_cooling_night_high','free_cooling_night_low','free_cooling_room_cancel'].map(role => settingsField(role)),
    FIELD('cooling_start_hour', 'Frikjøling – start time', 'number', 'free_cooling_start_time_h',{optional:true}),
    FIELD('cooling_start_minute', 'Frikjøling – start minutt', 'number', 'free_cooling_start_time_m',{optional:true}),
    FIELD('cooling_end_hour', 'Frikjøling – slutt time', 'number', 'free_cooling_end_time_h',{optional:true}),
    FIELD('cooling_end_minute', 'Frikjøling – slutt minutt', 'number', 'free_cooling_end_time_m',{optional:true}),
    FIELD('cooling_min_supply', 'Frikjøling – minste tilluftnivå', 'select', 'free_cooling_min_saf',{optional:true}),
    FIELD('cooling_min_extract', 'Frikjøling – minste avtrekksnivå', 'select', 'free_cooling_min_eaf',{optional:true}),
  ];
  const SETTING_SECTIONS = [
    {key:'temperature',name:'Temperatur og ECO',icon:'mdi:thermometer'},
    {key:'cooling',name:'Frikjøling',icon:'mdi:weather-windy'},
  ];
  const SETTING_LABELS = {free_cooling_day_min:'Daggrense',free_cooling_night_high:'Øvre nattgrense',free_cooling_night_low:'Nedre nattgrense',free_cooling_room_cancel:'Avbryt ved rom-/avtrekkstemperatur',cooling_min_supply:'Minste tilluftnivå',cooling_min_extract:'Minste avtrekksnivå'};
  const SETTINGS_STYLE = `
    :host{container-type:inline-size}ha-card{display:block;padding:18px;border-radius:22px;background:var(--card-background-color,#1c1c1c);color:var(--primary-text-color,#e2e8f0)}
    .settings-menu{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.setting-topic{min-height:150px;padding:16px 10px;gap:8px;border-radius:20px;text-align:center;overflow-wrap:anywhere}
    .setting-topic ha-icon{--mdc-icon-size:32px}.setting-topic strong{font-size:16px}.setting-reading{font-size:22px;font-weight:800;line-height:1.25}.setting-sub{font-size:12px;color:var(--secondary-text-color,#9b9b9b);line-height:1.35}.setting-topic:last-child:nth-child(odd){grid-column:1/-1}
    .settings-panel{margin-top:20px;padding-top:18px;border-top:1px solid var(--divider-color,#636363);font-size:15px;line-height:1.5}.settings-panel[hidden]{display:none}.settings-panel h3{font-size:21px;margin:0 0 8px}.settings-panel p{margin:8px 0 16px}.panel-title{display:flex;align-items:center;gap:10px}.panel-title ha-icon{--mdc-icon-size:28px;}
    .readouts{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0 18px}.readout{flex:1 1 130px;padding:10px 12px;border-radius:14px;background:rgba(127,127,127,.07);overflow-wrap:anywhere}.readout[data-role="regulation_mode"]{flex-basis:100%}.readout span{display:block;font-size:12px;color:var(--secondary-text-color,#9b9b9b)}.readout strong{display:block;margin-top:2px;font-size:16px}
    .setting-control{margin:12px 0;padding:14px;border:1px solid var(--divider-color,#636363);border-radius:16px;background:rgba(127,127,127,.035)}.setting-control label,.control-label{display:block;font-size:15px;font-weight:650;margin-bottom:5px;overflow-wrap:anywhere}.reported,.draft-note{font-size:12px;line-height:1.4;color:var(--secondary-text-color,#9b9b9b);margin:4px 0}.draft-note[data-pending=true]{color:var(--primary-color,#03a9f4)}
    .number-entry{display:grid;grid-template-columns:44px minmax(0,1fr) 44px;gap:8px;margin-top:10px}.number-entry button,.apply,.switch-button,.settings-close,.info-button{min-height:44px;border-radius:12px;padding:8px 12px;font-size:15px;line-height:1.3;gap:4px}.number-entry button{font-size:24px;padding:4px}.apply{margin-top:10px;min-width:78px;width:auto;margin-left:auto;background:rgba(3,169,244,.14);color:inherit;border:1px solid var(--primary-color,#03a9f4);font-weight:700}
    input,select{font:inherit;line-height:1.4;min-width:0;min-height:44px;box-sizing:border-box;width:100%;padding:8px 10px;border:1px solid var(--divider-color,#636363);border-radius:10px;background:var(--card-background-color,#1c1c1c);color:inherit}input[type=number]{font-size:20px;text-align:center}input[type=time]{font-size:20px}input:focus-visible,select:focus-visible{outline:2px solid var(--primary-color,#03a9f4);outline-offset:1px}input:disabled,select:disabled{opacity:.55}
    .switch-row{display:flex;align-items:center;justify-content:space-between;gap:12px}.switch-row .control-label{margin:0}.switch-button{min-width:76px;flex-direction:row}.switch-button[aria-checked=true]{background:rgba(3,169,244,.16);color:inherit;border-color:var(--primary-color,#03a9f4)}
    .time-error{color:var(--vsr-red);font-weight:600;font-size:14px;margin-top:6px}.time-error:empty{display:none}
    input[type=time][aria-invalid=true]{border:2px solid var(--vsr-red)}
    .time-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.time-grid .setting-control{min-width:0;margin-top:0}.select-control select{margin-top:6px}
    details{border:1px solid var(--divider-color,#636363);border-radius:14px;margin:16px 0;padding:0 12px}summary{cursor:pointer;min-height:44px;box-sizing:border-box;padding:12px 0;font-weight:650}details>div{padding-bottom:10px}
    .info-table{width:100%;border-collapse:collapse;table-layout:fixed}.info-table td{padding:10px 4px;border-bottom:1px solid var(--divider-color,#636363);vertical-align:top;overflow-wrap:anywhere}.info-table td:first-child{width:48%}.info-button{display:block;width:100%;text-align:left;background:transparent;border:0;padding:8px 0;font:inherit;overflow-wrap:anywhere}.info-button .source{display:block;font:12px/1.4 monospace;color:var(--secondary-text-color,#9b9b9b);margin-top:4px}
    .settings-foot{display:flex;justify-content:flex-end;margin-top:16px}.settings-close{flex-direction:row}.settings-close ha-icon{--mdc-icon-size:20px}.setting-feedback{font-size:14px;line-height:1.5;padding:10px 12px;border-radius:12px;margin:12px 0;background:rgba(3,169,244,.10)}.setting-feedback:empty{display:none}.setting-error{background:rgba(239,68,68,.12);color:var(--error-color,#ef4444)}
    @container(max-width:380px){ha-card{padding:12px}.settings-menu{gap:8px}.setting-topic{padding:14px 6px;min-height:144px}.setting-reading{font-size:20px}.setting-control{padding:10px}.time-grid{grid-template-columns:minmax(0,1fr)}}
  `;
  const DURATION_STYLE = `
    button.active,button.mode-open{background:var(--vsr-blue);border-color:var(--vsr-blue);color:var(--vsr-on-blue);box-shadow:none}
    button.active>ha-icon,button.active>small,button.mode-open>ha-icon,button.mode-open>small{color:inherit}
    button.active .mode-disclosure,button.mode-open .mode-disclosure{color:inherit}
    button.active:hover,button.mode-open:hover{box-shadow:inset 0 0 0 1px var(--vsr-on-blue)}
    .state-chip[data-tone=active]{background:var(--vsr-green);color:light-dark(#ffffff,#101a26)}
    .state-chip[data-tone=selected]{background:var(--vsr-surface);color:var(--vsr-blue)}
    .state-chip ha-icon{color:inherit}
    .mode-disclosure{display:inline-flex;justify-content:center;color:var(--vsr-secondary);margin-top:0}.mode-disclosure ha-icon{--mdc-icon-size:18px;color:inherit}
    .visually-hidden{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0}
    .duration-panel{padding:14px;border:2px solid var(--vsr-blue);border-radius:12px;margin:16px 0;background:var(--vsr-surface)}
    .duration-panel h3{font-size:18px;margin:0}.duration-panel .panel-title{margin-bottom:12px}.duration-panel .panel-title ha-icon{color:var(--vsr-blue);flex:none}
    .duration-panel .setting-control{margin-bottom:0}.duration-actions{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px;margin-top:14px}
    .duration-actions .apply{margin:0;width:auto;min-width:78px;white-space:normal}.duration-save{background:var(--vsr-field);color:var(--vsr-blue);border-color:var(--vsr-blue)}
    .duration-readonly{margin-top:12px}.duration-readonly .info-button{font-size:20px;font-weight:600}.duration-readonly small{display:block;font-size:13px;line-height:1.5;color:var(--vsr-secondary)}.duration-help{margin-top:12px!important}
    .notice{background:var(--vsr-amber);color:light-dark(#ffffff,#101a26)}
    .error,.setting-error{background:var(--vsr-red);color:light-dark(#ffffff,#101a26)}
    .setting-feedback:not(.setting-error){background:var(--vsr-field);border-left:4px solid var(--vsr-blue)}
    @container(max-width:380px){.duration-panel{padding:10px}.duration-actions{gap:6px}}
  `;

  // SAVE 2.1.0 exposes 0..23 as min/max, but its write guard excludes 09..20.
  function coolingTimeError(value) {
    const match = typeof value === 'string' && value.match(/^([01]\d|2[0-3]):[0-5]\d$/);
    if (!match) return 'Velg et gyldig klokkeslett.';
    const hour = Number(match[1]);
    return hour > 8 && hour < 21 ? 'Velg en tid mellom kl. 21:00 og 08:59.' : '';
  }

  class Vsr300SettingsCard extends NativeSettingsCard {
    static fields = SETTINGS_FIELDS;
    static defaultTitle = 'Innstillinger';
    constructor() {
      super();this._section=null;this._detailsOpen={};
      this.shadowRoot.addEventListener('submit',event=>{
        event.preventDefault();const form=event.target;
        if(!(form instanceof HTMLFormElement)||this._busy)return;
        if(form.dataset.selectForm)this._setSelect(form.dataset.selectForm);
        else if(form.dataset.timeForm)this._setTime(form.dataset.timeForm);
      });
      this.shadowRoot.addEventListener('click',event=>{
        const button=event.composedPath().find(el=>el instanceof HTMLElement&&el.matches('button'));
        if(!button||button.disabled)return;
        if(button.dataset.section){this._section=this._section===button.dataset.section?null:button.dataset.section;this._renderIfReady();}
        else if(button.hasAttribute('data-settings-close')){const previous=this._section;this._section=null;this._renderIfReady();this.shadowRoot.querySelector(`[data-section="${previous}"]`)?.focus({preventScroll:true});}
        else if(button.dataset.switchRole){const role=button.dataset.switchRole,current=binary(this._hass.states,this._config.entities[role]);if(current!==null)this._run([[role,!current]],role);}
      });
    }
    setConfig(config) {
      if(!config||typeof config!=='object'||Array.isArray(config))throw new Error('Kortoppsettet må være et objekt.');
      const options={};for(const section of SETTING_SECTIONS){const key='show_'+section.key;if(config[key]!=null&&typeof config[key]!=='boolean')throw new Error('Temavalg må være på eller av.');options[key]=config[key]??true;}
      super.setConfig({...config,...options,show_title:config.show_title??true});
    }
    static getStubConfig(){return{...super.getStubConfig(),show_title:true,...Object.fromEntries(SETTING_SECTIONS.map(s=>['show_'+s.key,true]))};}
    static optionForm(){
      const form=super.optionForm(),label=form.computeLabel;
      form.schema.find(f=>f.name==='show_title').default=true;
      form.schema.splice(2,0,...SETTING_SECTIONS.map(s=>({name:'show_'+s.key,default:true,selector:{boolean:{}}})));
      form.computeLabel=f=>SETTING_SECTIONS.find(s=>'show_'+s.key===f.name)?'Vis '+SETTING_SECTIONS.find(s=>'show_'+s.key===f.name).name:label(f);
      return form;
    }
    getCardSize(){return this._section?15:6;}
    _setSelect(role){this._run([[role,this._drafts[role]??this._entity(role)?.state]],role);}
    _timeValue(kind){
      const hour=number(this._hass.states,this._config.entities['cooling_'+kind+'_hour']),minute=number(this._hass.states,this._config.entities['cooling_'+kind+'_minute']);
      return Number.isInteger(hour)&&hour>=0&&hour<=23&&Number.isInteger(minute)&&minute>=0&&minute<=59?String(hour).padStart(2,'0')+':'+String(minute).padStart(2,'0'):null;
    }
    _rememberDraft(event) {
      super._rememberDraft(event);
      const input = event.target;
      if (!this._busy && input.matches('input[type=time]')) {
        const error = coolingTimeError(input.value);
        input.setAttribute('aria-invalid', String(!!error));
        input.form.querySelector('[data-time-error]').textContent = error;
      }
    }
    _setTime(kind) {
      if (!['start', 'end'].includes(kind)) return;
      const raw = this._drafts['time_' + kind] ?? this._timeValue(kind);
      // Validate the pair before _run can skip an unchanged hour and send minutes.
      if (coolingTimeError(raw)) {
        this._renderIfReady();
        this.shadowRoot.querySelector('#time-' + kind)?.focus();
        return;
      }
      const [hour, minute] = raw.split(':').map(Number);
      return this._run([['cooling_' + kind + '_hour', hour], ['cooling_' + kind + '_minute', minute]], 'time_' + kind);
    }
    _switchControl(role,label){
      if(!this._config.entities[role])return'';const current=binary(this._hass.states,this._config.entities[role]);
      return`<div class="setting-control switch-row"><span class="control-label">${escape(label)}</span><button class="switch-button" type="button" role="${current===null?'button':'switch'}" aria-label="${escape(label+(current===null?' – status ukjent':''))}" ${current===null?'':`aria-checked="${current}"`} data-switch-role="${role}" data-focus-key="switch-${role}" ${this._busy||current===null?'disabled':''}>${current===null?'Ukjent':current?'På':'Av'}</button></div>`;
    }
    _selectControl(role){
      if(!this._config.entities[role])return'';const entity=this._entity(role),options=Array.isArray(entity?.attributes?.options)?entity.attributes.options.filter(v=>typeof v==='string'):[],raw=this._drafts[role]??entity?.state,disabled=this._busy||!entity||entity.state==='unavailable'||!options.length;
      const names={normal:'Normal',high:'Høy',maximum:'Maksimum'};
      return`<form class="setting-control select-control" data-select-form="${role}"><label for="input-${role}">${escape(SETTING_LABELS[role]||this._field(role).label)}</label><div class="reported">Rapportert: ${escape(names[entity?.state]||this._display(role))}</div><select id="input-${role}" data-draft-key="${role}" data-focus-key="input-${role}" ${disabled?'disabled':''} required><option value="" ${options.includes(raw)?'':'selected'} disabled>Velg nivå</option>${options.map(option=>`<option value="${escape(option)}" ${option===raw?'selected':''}>${escape(names[option]||option)}</option>`).join('')}</select><div class="draft-note" data-draft-note>${Object.hasOwn(this._drafts,role)?'Ikke lagret':''}</div><button class="apply" type="submit" data-focus-key="apply-${role}" ${disabled?'disabled':''}>Bruk</button></form>`;
    }
    _timeControl(kind){
      const hour='cooling_'+kind+'_hour',minute='cooling_'+kind+'_minute';if(!this._config.entities[hour]&&!this._config.entities[minute])return'';
      const disabled=this._busy||!this._numberModel(hour).valid||!this._numberModel(minute).valid,value=this._drafts['time_'+kind]??this._timeValue(kind)??'';
      const error = disabled || (!value && !Object.hasOwn(this._drafts, 'time_' + kind)) ? '' : coolingTimeError(value);
      return`<form class="setting-control" novalidate data-time-form="${kind}"><label for="time-${kind}">${kind==='start'?'Start':'Slutt'}</label><div class="reported">Rapportert: ${escape(this._timeValue(kind)||'Ukjent')}</div><input id="time-${kind}" type="time" step="60" aria-invalid="${!!error}" aria-describedby="time-hint time-error-${kind}" data-draft-key="time_${kind}" data-focus-key="time-${kind}" value="${escape(value)}" ${disabled?'disabled':''} required/><div id="time-error-${kind}" class="time-error" role="alert" data-time-error>${escape(error)}</div><div class="draft-note" data-draft-note>${Object.hasOwn(this._drafts,'time_'+kind)?'Ikke lagret':''}</div><button class="apply" type="submit" data-focus-key="apply-time-${kind}" ${disabled?'disabled':''}>Bruk</button></form>`;
    }
    _readouts(roles){return`<div class="readouts">${roles.filter(role=>this._config.entities[role]).map(role=>`<div class="readout" data-role="${role}"><span>${escape(this._field(role).label)}</span><strong>${escape(this._display(role))}</strong></div>`).join('')}</div>`;}
    _details(key,label,content){return`<details data-details="${key}" ${this._detailsOpen[key]?'open':''}><summary data-focus-key="details-${key}">${label}</summary><div>${content}</div></details>`;}
    _summaries(){
      const start=this._timeValue('start'),end=this._timeValue('end');
      return{
        temperature:{label:this._display('supply_setpoint'),sub:'ECO '+this._display('eco_enabled')},
        cooling:{label:this._display('free_cooling_enabled'),sub:start&&end?start+'–'+end:'Tidsvindu ukjent'},
      };
    }
    _panel(section){
      let content='';
      if(section.key==='temperature')content=`<p>Valgt temperatur og ECO. Rapportert reguleringstype viser hvordan settpunktet skal vurderes.</p>${this._config.entities.regulation_mode?`<p class="regulation-note">Regulerer etter: <strong>${escape(({supply_air:'Tilluft',room:'Rom',exhaust:'Avtrekk'})[this._entity('regulation_mode')?.state]||this._display('regulation_mode'))}</strong></p>`:''}${this._numberControl('supply_setpoint','Temperatursettpunkt')}${this._switchControl('eco_enabled','ECO aktivert')}${this._details('eco','Flere innstillinger',this._numberControl('eco_offset','ECO – senking av ettervarmegrense'))}`;
      if(section.key==='cooling')content=`<p>Tillat frikjøling og velg tidsvindu. Aktiv drift rapporteres separat av aggregatet.</p>${this._readouts(['free_cooling_active'])}${this._switchControl('free_cooling_enabled','Frikjøling tillatt')}<p id="time-hint">Start og slutt må ligge mellom <strong>21:00 og 08:59</strong>. Tidsrommet kan krysse midnatt.</p><div class="time-grid">${this._timeControl('start')}${this._timeControl('end')}</div>${this._details('cooling','Flere innstillinger',['free_cooling_day_min','free_cooling_night_high','free_cooling_night_low','free_cooling_room_cancel'].map(role=>this._numberControl(role)).join('')+this._selectControl('cooling_min_supply')+this._selectControl('cooling_min_extract'))}`;
      return`<section class="settings-panel" aria-labelledby="settings-panel-title"><div class="panel-title"><ha-icon icon="${section.icon}" aria-hidden="true"></ha-icon><h3 id="settings-panel-title">${section.name}</h3></div>${content}<div class="settings-foot"><button type="button" class="settings-close" data-settings-close data-focus-key="close"><ha-icon icon="mdi:close" aria-hidden="true"></ha-icon>Lukk</button></div></section>`;
    }
    _render(){
      for(const detail of this.shadowRoot.querySelectorAll('details[data-details]'))this._detailsOpen[detail.dataset.details]=detail.open;
      const focus=this.shadowRoot.activeElement?.dataset.focusKey||this._pendingFocus;
      const sections=SETTING_SECTIONS.filter(s=>this._config['show_'+s.key]),section=sections.find(s=>s.key===this._section),summaries=this._summaries();if(!section)this._section=null;
      this.shadowRoot.innerHTML=`<style>${SHARED_STYLE}${SETTINGS_STYLE}${UI_STYLE}${STRONG_HIGHLIGHT_STYLE}</style><ha-card>${this._heading()}<div class="settings-menu">${sections.map(s=>`<button class="setting-topic" type="button" data-section="${s.key}" data-focus-key="topic-${s.key}" aria-expanded="${this._section===s.key}" aria-controls="settings-content"><ha-icon icon="${s.icon}" aria-hidden="true"></ha-icon><strong>${s.name}</strong><span class="setting-reading">${escape(summaries[s.key].label)}</span><span class="setting-sub">${escape(summaries[s.key].sub)}</span></button>`).join('')}</div><div class="setting-feedback" role="status">${escape(this._message)}</div><div class="setting-feedback setting-error" role="alert">${escape(this._error)}</div><div id="settings-content">${section?this._panel(section):''}</div>${sections.length?'':'<p>Velg hvilke temaer som skal vises i kortets oppsett.</p>'}</ha-card>`;
      if(focus)Array.from(this.shadowRoot.querySelectorAll('[data-focus-key]')).find(el=>el.dataset.focusKey===focus)?.focus({preventScroll:true});
    }
  }

  const DIAGNOSTIC_USE = {
    countdown: 'Uten denne vises ikke gjenstående tid i tidsstyrte moduser.',
    free_cooling_state: 'Gir blant annet dagfase og temperaturdiagnostikk.',
    free_cooling_reliable: 'Viser om temperaturene kan brukes til frikjøling.',
    overheat_temperature: 'Ekstra temperaturinformasjon i forklaringen om ettervarme.',
    legacy_eco: 'Eldre ECO-signal, kun til sammenligning.',
    legacy_triac: 'Eldre TRIAC-signal. Prosentvis pådrag hentes fra en annen sensor.',
  };
  class Vsr300Editor extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: 'open' });
      this.shadowRoot.innerHTML = `<style>
        :host{display:block;color:var(--primary-text-color);font:inherit}
        *{box-sizing:border-box}h3,p{margin:0}h3{font-size:16px;line-height:1.4;font-weight:600}
        .panel,details{border:1px solid var(--divider-color,#8797a54d);border-radius:15px;margin:12px 0;overflow:hidden}
        .panel,.body{padding:15px}.unit{display:flex;align-items:center;gap:12px}
        .unit ha-icon{color:var(--primary-color,#0388cc);--mdc-icon-size:28px}
        .unit div{min-width:0;overflow-wrap:anywhere}
        .eyebrow,small,p{display:block;font-size:13px;line-height:1.5;color:var(--secondary-text-color,inherit)}
        .eyebrow{font-size:11px;letter-spacing:.08em;font-weight:600;text-transform:uppercase}
        .meter{height:6px;border-radius:5px;background:var(--divider-color,#8797a54d);margin:15px 0 8px;overflow:hidden}
        .meter div{height:100%;background:var(--primary-color,#0388cc)}
        .stats{font-weight:600;font-size:14px}.problem{margin:7px 0;border-left:3px solid var(--warning-color,#dd8d16);padding-left:10px}
        summary{padding:14px 15px;font-weight:600;cursor:pointer}details[open] summary{border-bottom:1px solid var(--divider-color,#8797a54d)}
        summary::marker{color:var(--primary-color,#0388cc)}
        label{display:block;font-size:14px;font-weight:500;margin:12px 0}
        select,button{min-height:44px;font:inherit;color:inherit;border:1px solid var(--divider-color,#8797a54d);border-radius:9px;background:var(--card-background-color,Canvas);padding:9px;cursor:pointer}
        select{width:100%;margin-top:5px;text-overflow:ellipsis}
        select:focus-visible,summary:focus-visible,button:focus-visible{outline:2px solid var(--primary-color);outline-offset:2px}
        button{color:var(--primary-color,#0388cc);margin-top:10px;font-weight:600}
        ha-form{display:block}
        #rows{padding:0 13px;container-type:inline-size;overflow-wrap:anywhere}
        #rows>.problem{margin-block:14px}
        .row{border-bottom:1px solid var(--divider-color,#8797a54d);font-size:14px}
        .row:last-child{border-bottom:0}
        .binding{width:100%;display:grid;grid-template-columns:minmax(0,1fr) 42px;
          align-items:center;gap:6px;text-align:left;margin:0;color:inherit;
          background:transparent;border:0;padding:13px 0}
        .binding:focus-visible{outline-offset:-2px}
        .head{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px}
        .name{font-size:15px;line-height:1.35;flex:1 1 150px;min-width:0}
        .tag{display:inline-flex;align-items:center;gap:6px;line-height:1.45;font-size:12px;
          padding:2px 9px;border-radius:16px;background:var(--wash);color:var(--ink);font-weight:650}
        .tag:before{content:"";width:7px;height:7px;border-radius:50%;background:currentColor}
        .automatic{--ink:light-dark(#086044,#7ce7bb);--wash:light-dark(#daf5e9,#104334)}
        .manual{--ink:light-dark(#104da0,#a8d5ff);--wash:light-dark(#e2edff,#123964)}
        .warning{--ink:light-dark(#894200,#ffcb82);--wash:light-dark(#ffedcc,#553612)}
        .missing{--ink:light-dark(#a71a29,#ffb8b8);--wash:light-dark(#ffe2e3,#58232a)}
        .binding small{margin-top:4px;font-weight:400;line-height:1.4}
        .pen{display:grid;place-items:center;width:38px;height:38px;border-radius:11px;
          background:light-dark(#edf3fa,#223547);color:light-dark(#215788,#a5d4ff)}
        .pen svg{width:20px;height:20px}
        .binding[aria-expanded=true] .pen,.actions .primary{background:light-dark(#175ca2,#9ad1ff);color:light-dark(white,#062844)}
        .edit{border-left:3px solid light-dark(#2768aa,#98cfff);padding:3px 0 2px 12px;margin-bottom:14px}
        .edit label,.edit .caption{display:block;font-size:13px;font-weight:600}
        .edit label{margin-bottom:0}.edit select{display:block;min-width:0;max-width:100%;font-size:16px;font-weight:400}
        .edit .auto-id,.edit .draft-id{display:block;font-size:13px;line-height:1.45;margin-top:4px}
        .actions{display:flex;gap:7px;flex-wrap:wrap;margin:12px 0 8px}
        .actions button{flex:1 1 auto;color:inherit;font-size:14px;padding:8px 10px;margin:0}
        .actions .primary{border:none;font-weight:700}
        .actions button:disabled{opacity:.5;cursor:default}
        @container(max-width:335px){
          .name{flex-basis:100%}.actions .primary{flex-basis:100%}
        }
      </style>
      <div class="panel" id="summary" aria-live="polite"></div>
      <div id="external"></div>
      <details><summary>Visning</summary><div class="body"><ha-form id="appearance"></ha-form></div></details>
      <details id="bindings"><summary>Entitetskoblinger</summary><div id="rows"></div></details>`;
      this.shadowRoot.addEventListener('change', event => {
        const target = event.target;
        if (target.id === 'unit') {
          this._draft = null;
          this._emit({ ...this._config, device_id: target.value, overrides: undefined });
        } else if (target.id === 'choice' && this._draft) {
          this._draft.value = target.value;
          this._syncDraft();
        }
      });
      this.shadowRoot.addEventListener('click', event => {
        const button = event.target.closest('button');
        if (!button || button.disabled) return;
        if (button.id === 'tidy') this._emit(this._config);
        else if (button.dataset.edit) this._toggleRow(button.dataset.edit);
        else if (button.dataset.action) this._finishRow(button.dataset.action);
      });
      this._el('bindings').addEventListener('toggle', event => {
        if (!event.target.open && this._draft) {
          this._draft = null;
          this._rows();
        }
      });
      this._el('rows').addEventListener('keydown', event => {
        if (event.key === 'Escape' && this._draft) {
          event.preventDefault();
          event.stopPropagation();
          this._finishRow('close');
        }
      });
    }
    _el(id) { return this.shadowRoot.getElementById(id); }
    setConfig(config) {
      this._config = config;
      this._update();
    }
    set hass(hass) {
      const old = this._hass;
      this._hass = hass;
      this.style.colorScheme = typeof hass.themes?.darkMode === 'boolean' ? (hass.themes.darkMode ? 'dark' : 'light') : '';
      if (old?.entities !== hass.entities || old?.devices !== hass.devices ||
          old?.areas !== hass.areas || old?.connection !== hass.connection || !this._result) this._update();
      else this.shadowRoot.querySelectorAll('ha-form').forEach(form => { form.hass = hass; });
    }
    _emit(config) {
      this._config = compactConfig(config, this.cardType.fields);
      this._update();
      this.dispatchEvent(new CustomEvent('config-changed', {
        bubbles: true, composed: true, detail: { config: this._config },
      }));
    }
    _toggleRow(key) {
      const current = this._draft?.key === key;
      this._draft = current ? null : {
        key, device: this._result.device,
        initial: this._config.overrides?.[key] || '',
        value: this._config.overrides?.[key] || '',
      };
      this._rows();
      this._el('edit-' + key).focus();
    }
    _syncDraft() {
      const { value, initial } = this._draft;
      const select = this._el('choice');
      if (select) {
        const valid = !!value && select.value === value;
        this._el('draft-id').textContent = valid ? value : '';
        this._el('save').disabled = !valid || value === initial;
      }
      this._el('reset').disabled = !initial && !value;
    }
    _finishRow(action) {
      if (!this._draft) return;
      const { key, value, device, initial } = this._draft;
      const binding = this._result.bindings.find(b => b.field.key === key);
      if (!binding || !device || device !== this._result.device) return;
      // Revalidate the candidate against the latest snapshot, not the old DOM.
      if (action === 'save' && (!value || value === initial ||
          !binding.choices.some(entry => entry.entity_id === value))) return;
      this._draft = null;
      if (action === 'close' || (action === 'reset' && !initial)) {
        this._rows();
      } else {
        const next = { ...this._config, overrides: { ...this._config.overrides } };
        if (action === 'reset') delete next.overrides[key];
        else {
          next.device_id = device;
          next.overrides[key] = value;
        }
        this._emit(next);
      }
      this._el('edit-' + key)?.focus();
    }
    _form(form, schema, data, labels, helper, save) {
      form.hass = this._hass;
      form.schema = schema;
      form.data = data;
      form.computeLabel = labels;
      form.computeHelper = helper;
      form.onValue = save;
      if (!form.bound) {
        form.bound = true;
        form.addEventListener('value-changed', event => {
          event.stopPropagation();
          form.onValue(event.detail.value);
        });
      }
    }
    _update() {
      if (!this._hass || !this._config) return;
      const Card = this.cardType, form = Card.optionForm(), base = Card.getStubConfig();
      const values = Object.fromEntries(form.schema.map(f => [f.name, this._config[f.name] ?? base[f.name]]));
      this._form(this._el('appearance'), form.schema, values, form.computeLabel, form.computeHelper,
        changes => this._emit({ ...this._config, ...changes }));
      const local = Card.fields.find(f => !f.registryKey);
      if (local) {
        const root = this._el('external');
        if (!root.firstChild) root.innerHTML = '<details><summary>Valgfri sensor</summary><div class="body"><ha-form id="local"></ha-form></div></details>';
        this._form(this._el('local'), [{ name: local.key, selector: { entity: { filter: { domain: 'sensor' } } } }],
          { [local.key]: this._config.entities?.[local.key] || '' }, () => local.label,
          () => local.key === 'outdoor_max_24h' ? 'Velg en HA-statistikksensor med maksimum siste 24 timer for aggregatets utetemperatur. Brukes bare til kandidatvurderingen.' :
            'Velg luftfuktighet fra en utendørssensor (%). Kan stå tom.',
          entities => this._emit({ ...this._config, entities }));
      }
      const snapshot = registryFor(this._hass);
      if (snapshot !== this._snapshot) {
        this._snapshot = snapshot;
        this._disabled = [];
        this._diagnosing = false;
        if (snapshot?.pending) snapshot.pending.then(() => {
          if (this._snapshot === snapshot) this._draw();
        });
      }
      this._draw();
    }
    _draw() {
      const snap = this._snapshot, fields = this.cardType.fields, config = this._config;
      this._result = discover(config, fields, snap, this._disabled);
      const { device, devices, bindings, message } = this._result;
      const missing = bindings.filter(b => !b.id);
      if (device && snap && !snap.pending && !this._diagnosing && missing.length) {
        this._diagnosing = true;
        diagnosticsFor(this._hass, snap).then(rows => {
          if (this._snapshot !== snap) return;
          this._disabled = rows;
          this._draw();
        });
      }
      const total = bindings.length, found = total - missing.length;
      const label = id => deviceLabel(this._hass, id);
      const options = devices.map(id => this._option(id, label(id) + ' · ' + id.slice(-6), config.device_id)).join('');
      const count = status => missing.filter(b => b.status === status).length;
      const problems = ['Deaktivert','Flere treff','Mangler','Henter …'].filter(count)
        .map(status => status + ': ' + count(status)).join(' · ');
      const legacy = Object.keys(config.entities || {}).some(k => !fields.some(f => !f.registryKey && f.key === k))
        || ['show_filter', 'show_system', 'show_electric'].some(key => Object.hasOwn(config, key));
      this._el('summary').innerHTML = `
        <div class="unit"><ha-icon icon="mdi:hvac"></ha-icon><div><div class="eyebrow">Systemair Modbus</div>
        <h3>${device ? escape(label(device)) : 'Velg aggregat'}</h3></div></div>
        ${devices.length > 1 || config.device_id ? `<label>Aggregat<select id="unit">
          <option value="">${devices.length > 1 ? 'Velg aggregat …' : 'Automatisk'}</option>
          ${config.device_id && !device ? '<option selected disabled>Lagret aggregat mangler</option>' : ''}${options}</select></label>` : ''}
        ${device ? `<div class="meter"><div style="width:${100 * found / total}%"></div></div>
          <div class="stats">${found} av ${total} entiteter koblet</div>
          ${problems ? `<p class="problem">${problems}. Se Entitetskoblinger.</p>` : ''}` : `<p class="problem">${escape(message)}</p>`}
        ${snap?.failed || snap?.diagnosticError ? '<p class="problem">Kunne ikke hente alle registerdetaljer fra Home Assistant.</p>' : ''}
        ${legacy && device ? '<p>Kortet bruker automatisk oppsett. Fjern gamle koblinger fra YAML ved å rydde og deretter lagre kortet.</p><button id="tidy">Rydd i YAML</button>' : ''}`;
      this._rows();
    }
    _option(value, text, selected) {
      return `<option value="${escape(value)}" ${value === selected ? 'selected' : ''}>${escape(text)}</option>`;
    }
    _rows() {
      const { device, message, bindings } = this._result;
      const draft = this._draft;
      if (draft && (draft.device !== device || (this._config.overrides?.[draft.key] || '') !== draft.initial)) {
        this._draft = null;
      }
      const root = this._el('rows');
      if (!device) {
        root.innerHTML = `<p class="problem">${escape(message)}</p>`;
        return;
      }
      const rank = b => !b.id || b.stale ? 0 : b.status === 'Manuell' ? 1 : 2;
      const ordered = [...bindings].sort((a, b) => rank(a) - rank(b));
      root.innerHTML = `
        ${bindings.some(b => b.inactive) ? '<p class="problem">Aktiver ønsket entitet under Innstillinger → Enheter og tjenester → Entiteter. Filtrer på deaktiverte entiteter.</p>' : ''}
        ${ordered.map(b => this._row(b)).join('')}`;
      if (this._draft) this._syncDraft();
    }
    _row(binding) {
      const { field, id, status, inactive, stale } = binding;
      const open = field.key === this._draft?.key;
      const tone = stale ? 'warning' : status === 'Manuell' ? 'manual' : status === 'Automatisk' ? 'automatic' :
        status === 'Mangler' ? 'missing' : 'warning';
      const source = id || inactive?.entity_id || (status === 'Flere treff' ? 'Velg en av entitetene' : 'Ingen entitet koblet');
      return `<div class="row" data-key="${field.key}">
        <button type="button" class="binding" id="edit-${field.key}" data-edit="${field.key}"
          aria-expanded="${open}" ${open ? 'aria-controls="binding-editor"' : ''}>
          <span><span class="head"><span class="name">${escape(field.label)}</span>
            <span class="tag ${tone}">${stale ? 'Lagret valg mangler' : status}</span></span>
            <small>${stale && id ? 'Automatisk: ' : ''}${escape(source).replaceAll('_', '_<wbr>')}</small>
            ${!id && DIAGNOSTIC_USE[field.key] ? `<small>${DIAGNOSTIC_USE[field.key]}</small>` : ''}
          </span>
          <span aria-hidden="true" class="pen"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
            <path d="${open ? 'M6 15l6-6 6 6' : 'M4 16L16 4a2 2 0 0 1 3 0l1 1a2 2 0 0 1 0 3L8 20l-5 1z M14 6l4 4'}"/>
          </svg></span>
        </button>
        ${open ? this._rowEditor(binding) : ''}
      </div>`;
    }
    _rowEditor({ field, choices, automatic, multiple, inactive, stale }) {
      const { initial, value } = this._draft;
      const autoText = automatic || (multiple ? 'Flere treff – ingen valgt' :
        inactive ? 'Entiteten er deaktivert' : 'Ingen entydig kobling');
      const readable = ['sensor', 'binary_sensor'].includes(field.domain);
      // Put the distinguishing part first in narrow mobile pickers.
      const unit = this._hass.devices?.[this._draft.device];
      const prefix = unit?.name_by_user || unit?.name;
      const label = entry => {
        const name = this._hass.states?.[entry.entity_id]?.attributes?.friendly_name;
        if (!name) return entry.entity_id;
        return prefix && name.startsWith(prefix + ' ') ? name.slice(prefix.length + 1) : name;
      };
      const alternatives = choices.filter(e => e.entity_id !== automatic || e.entity_id === initial)
        .sort((a, b) => label(a).localeCompare(label(b), 'nb'));
      const hint = readable ? 'Velg en annen sensor på samme aggregat.' :
        multiple ? 'Bare entiteter for denne funksjonen kan velges.' : 'Betjeningen er låst til riktig funksjon.';
      return `<div class="edit" id="binding-editor" role="group" aria-labelledby="edit-${field.key}">
        <span class="caption">Automatisk kobling</span><span class="auto-id">${escape(autoText)}</span>
        ${stale ? `<p class="problem">Lagret valg er ikke tilgjengelig: ${escape(initial)}</p>` : ''}
        <p>${readable && !alternatives.length ? 'Ingen andre sensorer å velge mellom.' : hint}</p>
        ${alternatives.length ? `<label>Manuell kobling<select id="choice">
          <option value="" disabled selected>Velg entitet …</option>
          ${alternatives.map(e => this._option(e.entity_id, label(e) === e.entity_id ? e.entity_id :
            label(e) + ' · ' + e.entity_id, value)).join('')}
        </select></label><small id="draft-id" class="draft-id"></small>` : ''}
        <div class="actions">
          ${alternatives.length ? '<button type="button" id="save" data-action="save" class="primary">Lagre</button>' : ''}
          <button type="button" id="reset" data-action="reset">Tilbakestill</button>
          <button type="button" data-action="close">Lukk</button>
        </div>
        ${alternatives.length || initial ? '<small>Tilbakestill bruker automatisk kobling. Lagre også kortet i Home Assistant for å beholde endringen.</small>' : ''}
      </div>`;
    }
  }
  if (!customElements.get('vsr300-card-editor')) customElements.define('vsr300-card-editor', Vsr300Editor);

  for (const [name, constructor] of [['vsr300-svg-card', Vsr300SvgCard], ['vsr300-control-card', Vsr300ControlCard], ['vsr300-explanations-card', Vsr300ExplanationsCard], ['vsr300-settings-card', Vsr300SettingsCard]]) {
    if (!customElements.get(name)) customElements.define(name, constructor);
  }
  window.customCards = window.customCards || [];
  for (const [type, name, description] of [
    ['vsr300-svg-card', 'Systemair SVG', 'Prosessillustrasjon med temperaturer, pådrag, filterstatus og rapportert resttid.'],
    ['vsr300-control-card', 'Systemair Kontrollpanel', 'Modusknapper og justerbare varigheter gjennom Systemair-integrasjonen.'],
    ['vsr300-explanations-card', 'Systemair Status og forklaringer', 'Driftsstatuser, forklaringer, teknisk grunnlag og beregnet Huslast.'],
    ['vsr300-settings-card', 'Systemair Innstillinger', 'Temperatur, ECO og frikjøling.'],
  ]) if (!window.customCards.some(card => card.type === type)) window.customCards.push({ type, name, description, preview: true });
})();
