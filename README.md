# HUNZY Cycle Tracker

HUNZY is a privacy-minded period and cycle journal built with Expo, React Native, TypeScript and Expo Router.

## Run locally

```powershell
npm install
npm start
```

Use Expo Go or an Android/iOS simulator to open the development server. `npm run web` is also available for a browser preview.

## App structure

- `app/` — Expo Router onboarding flow and five primary tabs.
- `components/` — shared cards, buttons, headers, calendar days and form controls.
- `constants/theme.ts` — shared Light and Dark color palettes, typography, spacing and radius tokens.
- `store/ThemeContext.ts` — resolved theme access for screens and shared components.
- `utils/themePreference.ts` — System Default resolution and backward-compatible preference helpers.
- `store/AppContext.tsx` — UI-facing app state and local save/update actions.
- `services/repository.ts` — replaceable local persistence boundary, currently backed by AsyncStorage.
- `database/schema.ts` — versioned SQLite table foundation for cycle records.
- `services/notifications.ts` and `services/notificationPlan.ts` — local reminder permission, scheduling and reconciliation.
- `types/` — cycle, period, daily log, profile and preference models.

## Cycle estimates

Cycle intelligence is calculated locally from period-start dates in the existing AsyncStorage data. Valid consecutive starts produce cycle lengths between 15 and 60 days; malformed, duplicate, overlapping, future, and out-of-range records are excluded from analysis without changing saved dates. The arithmetic mean and observed min-to-max spread are reported. For prediction, intervals more than the greater of 7 days or 3 median absolute deviations from the median are treated as outliers; the median of the remaining intervals is the robust estimate. If there are no valid intervals, the estimate falls back to the user's typical cycle setting.

At least two valid cycle intervals are required before a fertile-window estimate is shown. Cycles whose observed spread is at least 8 days are treated as irregular for this estimate: the next-period estimate is marked low-confidence, calendar predictions are hidden, and no fertile window is displayed. Otherwise confidence increases with the amount of history. These thresholds are documented in `utils/cycleIntelligence.ts`.

The calendar method estimates ovulation 14 days before the next predicted period and the fertile window from 5 days before through 1 day after that date. These day offsets are passed as a `CyclePredictionMethodology` to the engine and can be configured without changing stored data. This is an approximate calendar method only; it cannot confirm ovulation, prevent pregnancy, diagnose a condition, or guarantee a period date. Stored user dates are never normalized or overwritten by analysis.

## Daily check-ins and personal patterns

The existing single-record-per-date `logs` map now accepts optional stable daily record IDs, symptom entries and 1–5 symptom severity, mood, energy, sleep-quality and sleep-duration fields. Older entries without those optional fields remain readable. Symptom selection, explicit "no symptoms", and leaving symptoms unrecorded are represented separately. Data stays in `@luma/app-data/v1`; no new permissions, services, or remote transmission were added.

Insights can be filtered to 30 days, 90 days or all history. Symptom frequency uses only dates on which symptoms were selected or explicitly recorded, while average severity uses only valid severity ratings. Severity direction compares the earlier and more recent halves of available ratings only when at least four exist. Mood and sleep summaries include observed entry counts. Cycle associations require at least three valid recorded cycle starts, and at least three tracked period days and three other tracked days; they are descriptive comparisons in the user's logs, not evidence of cause.

Use the Log tab to create or edit the check-in for a selected date, and Insights → Recent check-ins to review a record. A saved check-in can be deleted after confirmation; period history is rebuilt from the remaining records. A deletion is permanent.

## Local reminders

The Profile tab offers Light, Dark and System Default appearance modes, an estimated-period reminder (1, 2, 3 or 5 days before) and an optional daily wellbeing check-in. Reminder times use local 24-hour time. Existing settings remain in `@luma/app-data/v1`; new preference fields are optional and default to 09:00 for period reminders, 20:00 for daily check-ins and a two-day period lead time. Existing cycle history and wellbeing logs are not migrated or rewritten.

HUNZY requests notification permission only when a reminder is enabled. A previously denied permission is not requested again; enable notifications for HUNZY in the Android system settings and toggle the reminder back on. The app reconciles only its tagged local reminders when it starts, when reminder settings change, and when period history changes. Period reminders are withheld unless the existing cycle engine has a future, non-overdue estimate with moderate or high confidence and no irregular-history status. Only the next period reminder is scheduled at a time. Estimates are not guarantees, delivery may be delayed by Android power or notification settings, and calendar estimates cannot confirm ovulation or prevent pregnancy.

For notification testing, use an Android development build or standalone build on a device/emulator; Expo Go may not provide the native notification behavior required by the installed Expo SDK. On Android, install/run the app, enable each reminder from Profile, grant permission when asked, and verify the notification at its selected time (use a near-future period estimate or wait for a daily reminder). Disable a reminder and verify it is removed from Android's scheduled notifications. Reopen the app and edit a recorded period date to verify schedules are reconciled. This repository work has not verified delivery on a physical device.

## Appearance

Choose **Light**, **Dark** or **System Default** in Profile. System Default follows the device appearance live; if an older saved profile has no appearance value, it safely resolves to System Default. Light and Dark use separate coordinated warm palettes. The preference remains in the existing settings field in `@luma/app-data/v1`; cycle and wellbeing records are untouched. The native HUNZY splash screen stays visible until saved settings load, preventing the app UI from briefly rendering in the wrong theme.

## Checks

- `npm run typecheck` — strict TypeScript check.
- `npm test` — deterministic cycle, daily-wellbeing, reminder-planning and theme-preference tests using Node's built-in test runner and TypeScript type stripping (Node.js 22.6 or later).
