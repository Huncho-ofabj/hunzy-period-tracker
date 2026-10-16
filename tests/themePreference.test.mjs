import assert from 'node:assert/strict';
import test from 'node:test';
import { mergeAppearancePreference, resolveThemeMode } from '../utils/themePreference.ts';

const existingSettings = {
  notifications: true,
  appearance: 'light',
  privacyLock: false,
  cycleReminders: true,
  dailyWellbeingReminders: true,
  dailyReminderTime: '19:30',
};

test('Light and Dark preferences override the current device appearance', () => {
  assert.equal(resolveThemeMode('light', 'dark'), 'light');
  assert.equal(resolveThemeMode('dark', 'light'), 'dark');
});

test('System Default tracks either device appearance and defaults safely to Light', () => {
  assert.equal(resolveThemeMode('system', 'dark'), 'dark');
  assert.equal(resolveThemeMode('system', 'light'), 'light');
  assert.equal(resolveThemeMode(undefined, 'dark'), 'dark');
  assert.equal(resolveThemeMode(undefined, null), 'light');
});

test('theme preference persists through settings serialization without changing other preferences', () => {
  const changed = mergeAppearancePreference(existingSettings, 'dark');
  const restored = JSON.parse(JSON.stringify(changed));
  assert.equal(restored.appearance, 'dark');
  assert.equal(restored.notifications, true);
  assert.equal(restored.cycleReminders, true);
  assert.equal(restored.dailyWellbeingReminders, true);
  assert.equal(restored.dailyReminderTime, '19:30');
});

test('changing appearance returns a new settings value and leaves saved settings unchanged', () => {
  const changed = mergeAppearancePreference(existingSettings, 'system');
  assert.equal(existingSettings.appearance, 'light');
  assert.equal(changed.appearance, 'system');
  assert.notEqual(changed, existingSettings);
});
