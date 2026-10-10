# Luma

Luma is a privacy-minded period and cycle journal built with Expo, React Native, TypeScript and Expo Router.

## Run locally

```powershell
npm install
npm start
```

Use Expo Go or an Android/iOS simulator to open the development server. `npm run web` is also available for a browser preview.

## App structure

- `app/` — Expo Router onboarding flow and five primary tabs.
- `components/` — shared cards, buttons, headers, calendar days and form controls.
- `constants/theme.ts` — color, typography, spacing and radius tokens.
- `store/AppContext.tsx` — UI-facing app state and local save/update actions.
- `services/repository.ts` — replaceable local persistence boundary, currently backed by AsyncStorage.
- `database/schema.ts` — versioned SQLite table foundation for cycle records.
- `services/notifications.ts` — notification permission helper for future reminders.
- `types/` — cycle, period, daily log, profile and preference models.

Cycle estimates are intentionally limited to a date derived from the user's entered cycle length. The app does not calculate fertile windows or provide medical guidance.
