// HA display + extended registry simulation. No live calls or real IDs.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const fixture = require('./registry-fixture.cjs');
const definitions = new Map();
vm.runInNewContext(fs.readFileSync(require.resolve('../vsr300-cards.js'), 'utf8'), {
  window: {}, HTMLElement: class {},
  customElements: { get: k => definitions.get(k), define: (k, v) => definitions.set(k, v) },
});

function card(type, hass, config = {}) {
  const Card = definitions.get('vsr300-' + type + '-card');
  const c = Object.create(Card.prototype);
  c.style = {};
  c._renderIfReady = () => {};
  c.setConfig({ type: 'custom:vsr300-' + type + '-card', ...config });
  c.hass = hass;
  return c;
}
const platform = 'systemair_modbus';
const done = () => new Promise(resolve => setImmediate(resolve));
test('All 96 bindings survive arbitrary IDs, one batched request, no service calls', async () => {
  const { entities, expected } = fixture();
  const display = Object.fromEntries(Object.values(entities).map(
    ({ entity_id, translation_key, device_id, platform }) => [entity_id, { entity_id, device_id, translation_key, platform }]));
  const requests = [];
  const hass = { states: {}, entities: display, connection: {}, callWS: async msg => {
    requests.push(msg);
    return Object.fromEntries(msg.entity_ids.map(id => [id, entities[id]]));
  } };
  const counts = { svg: 24, control: 18, explanations: 38, settings: 16 };
  const cards = Object.keys(counts).map(type => card(type, hass));
  await done();
  assert.equal(requests.length, 1);
  assert.equal(requests[0].type, 'config/entity_registry/get_entries');
  assert.equal(requests[0].entity_ids.length, 4);
  for (const [i, c] of cards.entries()) {
    const ids = Object.entries(c.config.entities).filter(([, id]) => id);
    assert.equal(ids.length, Object.values(counts)[i]);
    for (const [role, id] of ids) assert.equal(id, expected[role], role);
    for (let n = 0; n < 30; ++n) c.hass = { ...hass, states: { unrelated: { state: String(n) } } };
    c.hass = { ...hass, entities: { ...display, 'sensor.unrelated': { platform: 'local' } } };
  }
  await done();
  assert.equal(requests.length, 1);
});
test('No cross-device commands, including after a selected unit disappears', async () => {
  const a = fixture(), b = fixture('two'), calls = [];
  const hass = { entities: { ...a.entities, ...b.entities }, states: {}, callService: async (...args) => calls.push(args) };
  for (const f of [a,b]) hass.states[f.expected.auto_button] = { state: 'unknown' };
  const c = card('control', hass, { entities: { auto_button: a.expected.auto_button } });
  await c._activate('auto');
  assert.equal(calls.length, 0);
  c.setConfig({ device_id: 'two', overrides: { auto_button: a.expected.auto_button } });
  await c._activate('auto');
  assert.equal(calls[0][2].entity_id, b.expected.auto_button);
  c.hass = { ...hass, entities: a.entities };
  await c._activate('auto');
  assert.equal(calls.length, 1);
  assert.equal(c.config.entities.auto_button, '');
});
test('Renames, duplicated keys and foreign platforms are handled without guessing', () => {
  const { entities, expected } = fixture();
  const id = expected.boost_button, renamed = 'button.new_name';
  const other = { ...entities[id], entity_id: renamed };
  const hass = { states: {}, entities: { ...entities, [renamed]: other } };
  const c = card('control', hass);
  assert.equal(c.config.entities.boost_button, '');
  c.setConfig({ device_id: 'one', overrides: { boost_button: renamed } });
  assert.equal(c.config.entities.boost_button, renamed);
  c.hass = { ...hass, entities: { ...entities, [renamed]: { ...other, platform: 'other' } } };
  assert.equal(c.config.entities.boost_button, id);
  c.setConfig({});
  delete entities[id];
  c.hass = { ...hass, entities: { ...entities, [renamed]: other } };
  assert.equal(c.config.entities.boost_button, renamed);
});
test('Local choices and appearance survive migration, retired and wrong IDs do not', () => {
  const { entities, expected } = fixture();
  const hass = { entities, states: {} };
  const c = card('explanations', hass, { show_sources: true, balance_tolerance: 0, entities: {
    outdoor_max_24h: 'sensor.has_statistics', recovery_output: expected.recovery_efficiency,
    electric_energy: 'sensor.old', electric_power: 'sensor.old_power', free_cooling_diagnosis: 'sensor.old_diagnosis',
  } });
  assert.equal(c.config.show_sources, true);
  assert.equal(c.config.balance_tolerance, 0);
  assert.equal(c.config.entities.outdoor_max_24h, 'sensor.has_statistics');
  assert.equal(c.config.entities.recovery_output, expected.recovery_output);
  assert.equal(c.config.entities.recovery_efficiency, expected.recovery_efficiency);
  assert.equal(c.config.entities.electric_energy, undefined);
  assert.equal(c.config.entities.electric_power, undefined);
  assert.equal(c.config.entities.free_cooling_diagnosis, undefined);
  assert.equal(c._visibleTopics().some(t => t.key === 'electric'), false);
  const svg = card('svg', hass, { animation: 'off', entities: { outdoor_humidity: 'sensor.external' } });
  assert.equal(svg.config.animation, 'off');
  assert.equal(svg.config.entities.outdoor_humidity, 'sensor.external');
});
test('Missing diagnostics or rejected lookups never block known controls or assign disabled sensors', async () => {
  const { entities, expected } = fixture();
  delete entities[expected.countdown].unique_id;
  entities[expected.legacy_triac].disabled_by = 'integration';
  const hass = { entities, states: {}, callWS: async () => { throw Error('denied'); } };
  const c = card('control', hass), e = card('explanations', hass);
  await done();
  assert.equal(c.config.entities.countdown, '');
  assert.equal(c.config.entities.boost_duration, expected.boost_duration);
  assert.equal(e.config.entities.legacy_triac, '');
});
test('Late registry responses cannot restore the previous unit', async () => {
  const a = fixture(), b = fixture('two');
  const original = a.entities[a.expected.countdown];
  a.entities[a.expected.countdown] = { ...original, unique_id: null };
  let resolve;
  const hass = { states: {}, connection: {}, entities: a.entities,
    callWS: () => new Promise(r => { resolve = r; }) };
  const c = card('control', hass);
  await done();
  c.hass = { ...hass, entities: b.entities };
  assert.equal(c.config.entities.auto_button, '');
  c.setConfig({ device_id: 'two' });
  resolve({ [original.entity_id]: original });
  await done();
  assert.equal(c.config.entities.countdown, b.expected.countdown);
});
