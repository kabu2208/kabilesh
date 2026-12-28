# Slate Signal — Disaster Safety & Recovery App

An offline-first **Expo Router (SDK 58)** mobile app with a high-contrast **Deep Slate (`#0B1220`) & Signal Orange (`#FF6B1A`)** theme, large readable text (`18px` body base + extra-large font toggle), `56px` minimum touch targets, light/dark modes, and **English / Tamil (`தமிழ்`)** support.

## Key Features

- **Calm / Crisis Toggle**: Crisis mode hides clutter and shows only **Am I Safe**, **Capture Damage**, and **Call Help**.
- **Am I Safe? Hazard Check**: 4-point check (**Gas smell**, **Live wires**, **Wall cracks**, **Rising water**). Any **Yes** immediately shows **DO NOT ENTER** and blocks damage capture.
- **Emergency Call & Family SMS Draft**: One-tap `tel:` buttons for **112**, **101**, **108**, and **1078** in a 2×2 dial grid, persisted family phone numbers (`expo-secure-store`), and an SMS draft with safety status and optional GPS coordinates.
- **Offline NDMA India Guidance Cards**: Bundled **Do now / Never do / After** cards for **Flood**, **Cyclone**, **Fire**, and **Earthquake** with offline search filtering, quick helpline bar, and `ndma.gov.in` sources shown.
- **Go-Bag Checklist**: SQLite-backed items with `YYYY-MM-DD` expiry dates, expiring-soon badges, and local push reminders (`expo-notifications`).
- **Tappable House Map**: Room tiles color-coded by worst open damage severity (`Clear`, `Low`, `Medium`, `High`, `Critical`), room filter chips (**All / With Open Damage / Clear**), and custom room creation.
- **Guided 3-Shot Damage Camera**: `expo-camera` workflow for **Wide**, **Close-up**, and **Scale Object** shots with timestamp, optional GPS, **SHA-256 fingerprint** (`expo-crypto` + `expo-file-system`), and a faint first-photo overlay for angle-matching retakes.
- **Voice Notes**: Record, play/pause, and delete voice notes with `expo-audio`.
- **Damage Logger & Timeline**: Icon-tile damage type/severity picker (auto-filling title & room), plus timeline stages (**Found**, **Inspected**, **Repair Started**, **Fixed**) with notes, photos, and ₹ costs.
- **Before / After Slider**: Draggable comparison slider (`PanResponder`).
- **Rupee Ledger (`₹`) & Weighted Recovery Summary**: Track **Losses**, **Repair Spend**, and **Relief / Insurance**, view the severity-weighted recovery ring (`low=1, medium=2, high/critical=3`), counts, last update, and **FIX THIS FIRST** priority ranking.
- **Claim-Ready PDF & Zip Backup/Restore**: Export room-grouped claim PDFs (`expo-print` + `expo-sharing`) and `.zip` backups (`jszip` + `expo-document-picker`) with overwrite confirmation.
- **Optional PIN / Fingerprint Lock**: Never blocks Crisis mode or safety screens (dedicated **Emergency & Safety Access** bypass button).
- **Demo Mode & Localization**: Clearly labelled **Flooded House Demo Mode**, **English / தமிழ்** language switcher, and **Extra-Large Font** toggle.

## Project Structure

```text
Source-Code/
  app.json                 # Icon, splash screen, permissions & Expo plugins
  eas.json                 # EAS Build profiles (preview = Android APK)
  jest.config.js           # ts-jest unit test config
  src/
    app/                   # Expo Router screens (_layout.tsx, index.tsx, explore.tsx)
    components/            # UI components, modals, camera, sliders, checklists
    constants/theme.ts     # Deep Slate & Signal Orange palette, large text, 56px targets
    data/                  # Offline NDMA guides & flooded house demo data
    db/                    # expo-sqlite schema (v4), migrations, typed repositories
    hooks/                 # Theme, i18n, safety state, optional app lock, reminders
    utils/                 # Weighted recovery/ranking math, PDF & zip backup helpers
    __tests__/             # Jest tests for recovery score, ranking & INR formatting
```

## Local Development

```powershell
cd Source-Code
npm install
npx expo start          # Expo Go / emulator
npx expo start --web    # Browser preview
```

## Verification

```powershell
npx tsc --noEmit        # TypeScript check
npm test                # Jest unit tests (recovery score, ranking, ₹ formatting)
```

## Build an Android APK with EAS Build

1. Install EAS CLI and log in to your Expo account:
   ```powershell
   npm install -g eas-cli
   eas login
   ```
2. Configure the project (first time only):
   ```powershell
   cd Source-Code
   eas init
   ```
3. Build the installable Android APK (`preview` profile in `eas.json`):
   ```powershell
   eas build --platform android --profile preview
   ```
4. When complete, EAS prints a download URL and QR code for the `.apk`.

## Permissions Used

| Permission | Purpose |
| :--- | :--- |
| Camera | Guided wide, close-up, and scale damage photos |
| Microphone | Voice notes describing damage and inspections |
| Location (optional) | Attach GPS coordinates to emergency SMS drafts and photos |
| Notifications | Local Go-Bag expiry reminders |
| Biometrics (optional) | Optional app lock (never blocks safety/emergency screens) |
