# Alfa HRMS Staff

The app that staff use on their own phones. One codebase (Expo, React Native) for Android and iPhone.
It reads and writes only through the HRMS server, mostly under `/api/v1/app`. The server decides the person and the company from the sign in, so the app never sends either.

## Try it out

    npm install
    EXPO_PUBLIC_API_URL=http://localhost:5000/api/v1 npx expo start --web

Without `EXPO_PUBLIC_API_URL` the app talks to https://hrms.webbea.qa. For a web browser, the server's `CORS_ORIGIN` must name the address that Expo prints.

## Before a pull request

    npm run typecheck && npm run lint && npm run check-pages && npm run check-words

`check-pages` fails when a new page can be opened without signing in. `check-words` lists English texts that have no Malayalam yet in `src/lib/ml.ts`.

## Android file

`scripts/build-apk.sh` makes the signed `.apk`. Raise `version` and `android.versionCode` in `app.json` first. Always sign with the same key: a phone refuses an update that is signed with another one. The key is not in this repository.

## iPhone

The same code runs on iPhone. Building it needs an Apple Developer account: `npx eas-cli@latest build --platform ios`.

## How news arrives

The app looks for news every 30 seconds while it is open, and about every 15 minutes or later in the background, when the phone allows it. Shift reminders are planned on the phone itself. No Firebase account is needed.
