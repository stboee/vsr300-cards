// SAVE 2.1: independent reference keys, synthetic IDs unrelated to the HA installation.
const keys = {
  "binary_sensor": {
    "eco_active": "eco_mode_active",
    "heater_active": "heating_active",
    "free_cooling_reliable": "free_cooling_reliable_temperatures",
    "alarm_a": "a_alarm",
    "alarm_b": "b_alarm",
    "alarm_c": "c_alarm",
    "filter_alarm": "filter_alarm",
    "filter_warning": "filter_warning_alarm",
    "free_cooling_active": "free_cooling_active",
    "cooker_hood_active": "cooker_hood_active",
    "legacy_eco": "eco_function_active",
    "pressure_guard_active": "pressure_guard_active"
  },
  "button": {
    "auto_button": "set_auto",
    "boost_button": "set_boost",
    "away_button": "set_away",
    "holiday_button": "set_holiday",
    "high_button": "fan_high",
    "low_button": "fan_low",
    "normal_button": "fan_normal",
    "party_button": "set_party"
  },
  "number": {
    "fireplace_duration": "fireplace_mode_duration",
    "away_duration": "away_mode_duration",
    "holiday_duration": "holiday_mode_duration",
    "free_cooling_day_min": "free_cooling_daytime_min_temp",
    "free_cooling_night_high": "free_cooling_night_high_limit",
    "free_cooling_night_low": "free_cooling_night_low_limit",
    "free_cooling_room_cancel": "free_cooling_room_cancel_temp",
    "cooling_end_minute": "free_cooling_end_time_m",
    "cooling_end_hour": "free_cooling_end_time_h",
    "cooling_start_minute": "free_cooling_start_time_m",
    "cooling_start_hour": "free_cooling_start_time_h",
    "eco_offset": "eco_heat_offset",
    "boost_duration": "refresh_mode_duration",
    "party_duration": "crowded_mode_duration",
    "supply_setpoint": "supply_air_setpoint"
  },
  "select": {
    "cooling_min_extract": "free_cooling_min_eaf",
    "cooling_min_supply": "free_cooling_min_saf",
    "manual_speed": "manual_speed",
    "mode_select": "mode_command"
  },
  "sensor": {
    "auto_source": "auto_mode_source",
    "free_cooling_state": "reg_free_cooling_state",
    "recovery_efficiency": "heat_recovery_efficiency",
    "active_season": "active_season",
    "extract_flow": "exhaust_air_flow_rate",
    "extract_temperature": "extract_temperature",
    "extract_rpm": "eaf_speed_rpm",
    "exhaust_temperature": "calculated_exhaust_temperature",
    "countdown": "reg_countdown_mode_time",
    "extract_humidity": "relative_moisture_extraction",
    "air_quality": "iaq_level_text",
    "mode": "mode_status_text",
    "overheat_temperature": "reg_overheat_temperature",
    "regulation_mode": "regulation_mode_text",
    "supply_flow": "supply_air_flow_rate",
    "supply_temperature": "supply_temperature",
    "supply_rpm": "saf_speed_rpm",
    "heater_output": "triac_after_manual_override",
    "legacy_triac": "reg_triac_control_signal",
    "outdoor_temperature": "outdoor_temperature",
    "recovery_output": "heat_recovery"
  },
  "switch": {
    "eco_enabled": "eco_mode",
    "free_cooling_enabled": "free_cooling"
  }
};
function fixture(device_id = 'one') {
  const entities = {}, expected = {};
  const config_entry_id = 'entry_' + device_id;
  for (const [domain, names] of Object.entries(keys)) {
    for (const [role, key] of Object.entries(names)) {
      const entity_id = domain + '.' + device_id + '_' + Object.keys(entities).length;
      entities[entity_id] = {
        entity_id, platform: 'systemair_modbus', device_id, config_entry_id,
        translation_key: key.startsWith('reg_') ? null : key,
        unique_id: config_entry_id + '_' + key,
      };
      expected[role] = entity_id;
    }
  }
  return { entities, expected };
}
module.exports = fixture;
