import assert from 'node:assert/strict';
import test from 'node:test';
import { buildReminderPlan, isValidReminderTime, planReminderChanges } from '../services/notificationPlan.ts';

const prediction = (overrides = {}) => ({
  nextPeriodStart: '2028-03-01',
  source: 'history',
  confidence: 'moderate',
  historyStatus: 'regular',
  isOverdue: false,
  isEstimate: true,
  ...overrides,
});

const settings = (overrides = {}) => ({
  notifications: true,
  appearance: 'light',
  privacyLock: false,
  cycleReminders: true,
  ...overrides,
});

test('validates configured local reminder times', () => {
  assert.equal(isValidReminderTime('00:00'), true);
  assert.equal(isValidReminderTime('23:59'), true);
  for (const value of ['24:00', '12:60', '9:30', 'noon', '']) {
    assert.equal(isValidReminderTime(value), false);
  }
});

test('plans the period reminder on the configured local date and time', () => {
  const plans = buildReminderPlan(settings({ periodReminderLeadDays: 2, reminderTime: '08:45' }), prediction(), new Date(2028, 1, 20, 12));
  assert.equal(plans.length, 1);
  assert.equal(plans[0].kind, 'period');
  assert.equal(plans[0].date.getFullYear(), 2028);
  assert.equal(plans[0].date.getMonth(), 1);
  assert.equal(plans[0].date.getDate(), 28);
  assert.equal(plans[0].date.getHours(), 8);
  assert.equal(plans[0].date.getMinutes(), 45);
});

test('does not schedule a period reminder when its estimated reminder date has passed', () => {
  const plans = buildReminderPlan(settings(), prediction({ nextPeriodStart: '2028-02-29' }), new Date(2028, 1, 28, 9));
  assert.deepEqual(plans, []);
});

test('suppresses period reminders for uncertain, irregular, overdue, or unavailable predictions', () => {
  const blocked = [
    prediction({ confidence: 'low' }),
    prediction({ confidence: 'insufficient' }),
    prediction({ historyStatus: 'irregular' }),
    prediction({ historyStatus: 'insufficient' }),
    prediction({ isOverdue: true }),
    prediction({ source: 'settings' }),
    prediction({ source: 'unavailable', nextPeriodStart: null }),
  ];
  for (const item of blocked) {
    assert.equal(buildReminderPlan(settings(), item, new Date(2028, 1, 20)).length, 0);
  }
});

test('plans one daily check-in using defaults for newly optional legacy preferences', () => {
  const legacySettings = settings({ cycleReminders: false, dailyWellbeingReminders: true });
  const plans = buildReminderPlan(legacySettings, prediction(), new Date(2028, 1, 20, 20));
  assert.deepEqual(plans, [{ kind: 'daily', hour: 20, minute: 0, signature: 'daily:20:00' }]);
  assert.equal(legacySettings.reminderTime, undefined);
});

test('disabled preferences produce no reminders', () => {
  assert.deepEqual(buildReminderPlan(settings({ notifications: false, dailyWellbeingReminders: true }), prediction()), []);
});

test('daily love note notifications are off by default and use only a saved note', () => {
  const baseline = settings({ cycleReminders: false });
  assert.deepEqual(buildReminderPlan(baseline, prediction(), new Date(2028, 1, 20)), []);

  const plans = buildReminderPlan(settings({
    cycleReminders: false,
    loveNotes: ['  ', 'You are doing better than you think.'],
    loveNoteNotifications: true,
    loveNoteTime: '07:35',
  }), prediction(), new Date(2028, 1, 20));

  assert.equal(plans.length, 1);
  assert.equal(plans[0].kind, 'love-note');
  assert.equal(plans[0].hour, 7);
  assert.equal(plans[0].minute, 35);
  assert.equal(plans[0].text, 'You are doing better than you think.');
  assert.match(plans[0].signature, /^love-note:07:35:/);
  assert.equal(/period|cycle|ovulation/i.test(plans[0].text), false);
});

test('does not plan daily love notes without text or with an invalid time', () => {
  assert.deepEqual(buildReminderPlan(settings({
    cycleReminders: false,
    loveNotes: [],
    loveNoteNotifications: true,
  }), prediction()), []);
  assert.deepEqual(buildReminderPlan(settings({
    cycleReminders: false,
    loveNotes: ['A note'],
    loveNoteNotifications: true,
    loveNoteTime: '24:00',
  }), prediction()), []);
});

test('changing the period preference removes only that reminder and preserves existing settings', () => {
  const before = settings({ dailyWellbeingReminders: true, dailyReminderTime: '19:30' });
  const after = { ...before, cycleReminders: false };
  const existing = buildReminderPlan(before, prediction(), new Date(2028, 1, 20))
    .map((plan, index) => ({ identifier: `reminder-${index}`, signature: plan.signature }));
  const changes = planReminderChanges(existing, buildReminderPlan(after, prediction(), new Date(2028, 1, 20)));
  assert.deepEqual(changes.toCancel, ['reminder-0']);
  assert.deepEqual(changes.toSchedule, []);
  assert.equal(before.cycleReminders, true);
  assert.equal(before.dailyWellbeingReminders, true);
  assert.equal(before.dailyReminderTime, '19:30');
});

test('reconciliation retains one matching notification, replaces stale ones, and removes duplicates', () => {
  const desired = [{ kind: 'daily', hour: 20, minute: 0, signature: 'daily:20:00' }];
  const changes = planReminderChanges([
    { identifier: 'keep', signature: 'daily:20:00' },
    { identifier: 'duplicate', signature: 'daily:20:00' },
    { identifier: 'obsolete', signature: 'period:old' },
  ], desired);
  assert.deepEqual(changes, { toCancel: ['duplicate', 'obsolete'], toSchedule: [] });
});

test('reconciliation schedules a newly changed reminder and cancels the old schedule', () => {
  const desired = [{ kind: 'daily', hour: 21, minute: 15, signature: 'daily:21:15' }];
  const changes = planReminderChanges([{ identifier: 'old', signature: 'daily:20:00' }], desired);
  assert.deepEqual(changes, { toCancel: ['old'], toSchedule: desired });
});
