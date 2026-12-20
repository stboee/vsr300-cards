// Offline checks for the SAVE 2.1.0 card contract. All HA services are stubs.
const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const cards = new Map();
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'vsr300-cards.js'), 'utf8'), {
  HTMLElement: class {}, window: {}, Intl,
  customElements: { get: k => cards.get(k), define: (k, cls) => cards.set(k, cls) },
});
function fixture(type) {
  const Card = cards.get('vsr300-' + type + '-card');
  const card = Object.create(Card.prototype);
  card._renderIfReady = () => {};
  card.shadowRoot = { querySelector: () => null, querySelectorAll: () => [] };
  card.setConfig({ ...Card.getStubConfig(), entities: { outdoor_humidity: 'sensor.outdoor' } });
  const states = {}, calls = [];
  card.style = {};
  card.hass = { ...require('./registry-fixture.cjs')(), states, callService: async (...args) => { calls.push(args); } };
  const ids = card.config.entities;
  function set(key, value, attributes = {}) {
    states[ids[key]] = { state: String(value), attributes };
  }
  return { card, ids, set, calls };
}

function snapshot() {
  const f = fixture('explanations');
  const { card, set } = f;
  const heater = { reheater_active: false, reheater_output_percent: 0 };
  set('recovery_output', 100, { unit_of_measurement: '%' });
  set('recovery_efficiency', 74.9, { ...heater, unit_of_measurement: '%' });
  set('exhaust_temperature', 8, { ...heater, unit_of_measurement: '°C' });
  set('outdoor_temperature', 3.3);
  set('extract_temperature', 22.0);
  set('supply_temperature', 17.3);
  set('heater_active', 'off');
  set('heater_output', 0);
  set('supply_flow', 200);
  set('extract_flow', 200);
  return { ...f, read: () => card._statuses().recovery };
}

test('Drive and calculated efficiency stay separate, even with missing or duplicated mappings', () => {
  const { ids, set, read } = snapshot();
  assert.match(read().label, /100\s% pådrag/);
  assert.match(read().kind, /74,9\s% virkningsgrad/);
  assert.equal(read().quality, 'active');
  set('recovery_efficiency', 'unknown');
  assert.equal(read().quality, 'unknown');
  assert.match(read().label, /100/);
  ids.recovery_efficiency = ids.recovery_output;
  assert.equal(read().kind, 'Virkningsgrad ukjent');
  ids.recovery_efficiency = '';
  assert.equal(read().quality, 'unknown');
});

test('Neither positive heating evidence nor imbalance is hidden; missing attributes are not zero', () => {
  const { set, read } = snapshot();
  set('exhaust_temperature', -4, { reheater_active: false, reheater_output_percent: null });
  assert.equal(read().quality, 'unknown');
  set('exhaust_temperature', -4, { reheater_active: false, reheater_output_percent: 2 });
  assert.match(read().assessment, /Ettervarme/);
  set('extract_flow', 185);
  assert.match(read().assessment, /Ettervarme.*Ubalanserte/);
  assert.equal(read().quality, 'attention');
  set('exhaust_temperature', -4, { reheater_active: false, reheater_output_percent: 0 });
  assert.match(read().assessment, /^Ubalanserte/);
  set('extract_flow', 186);
  assert.equal(read().quality, 'active');
  set('heater_active', 'on');
  assert.equal(read().quality, 'attention');
});

test('Zero tolerance flags a difference, not equal flows; no green verdict on stopped fans', () => {
  const { card, set, read } = snapshot();
  card.config.balance_tolerance = 0;
  assert.equal(read().quality, 'active');
  assert.equal(card._statuses().balance.detailTone, null);
  set('extract_flow', 199);
  assert.equal(read().quality, 'attention');
  set('supply_flow', 0);
  set('extract_flow', 0);
  assert.equal(read().quality, 'unknown');
});

test('Unavailability requires multiple integration entities, ignores local humidity and recovers', () => {
  const { card, set } = fixture('svg');
  set('outdoor_humidity', 50);
  set('mode', 'unavailable');
  assert.equal(card._unitUnavailable(), false);
  set('supply_temperature', 'unknown');
  assert.equal(card._unitUnavailable(), false);
  set('supply_temperature', 'unavailable');
  assert.equal(card._unitUnavailable(), true);
  set('mode', 'auto');
  assert.equal(card._unitUnavailable(), false);
});

for (const kind of ['start', 'end']) {
  test('Free cooling ' + kind + ': reject whole pair before calling HA, accept both limits', async () => {
    const { card, set, calls, ids } = fixture('settings');
    const hour = 'cooling_' + kind + '_hour', minute = 'cooling_' + kind + '_minute';
    set(hour, 9, { min: 0, max: 23, step: 1 });
    set(minute, 30, { min: 0, max: 59, step: 1 });
    const submit = raw => { card._drafts['time_' + kind] = raw; return card._setTime(kind); };
    for (const raw of ['09:00', '20:59', '10:30', '08:60', '24:00', '']) {
      await submit(raw);
      assert.equal(calls.length, 0);
      assert.match(card._timeControl(kind), /aria-invalid="true"/);
    }
    for (const raw of ['21:00', '00:00', '23:59', '08:59']) {
      await submit(raw);
      assert.deepEqual(calls.splice(0).map(([domain, service, data]) =>
        [domain, service, data.entity_id, data.value]), [
        ['number', 'set_value', ids[hour], Number(raw.slice(0, 2))],
        ['number', 'set_value', ids[minute], Number(raw.slice(3))],
      ]);
    }
  });
}
