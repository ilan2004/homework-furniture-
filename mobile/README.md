# Homework Staff app

React Native (Expo SDK 58). Roles and plan: [docs/03-mobile-app.md](../docs/03-mobile-app.md).

    npm install
    npm start          # scan the QR code with the Expo Go app
    npm test           # roles and business rules
    npm run typecheck

Sign in by tapping a person. Everything is demo data on the phone; **Me → Start the demo again** resets it.

| Folder | Holds |
|---|---|
| `app/` | Pages (file name = address) |
| `src/domain/` | Roles, rules and actions. No screens, fully tested |
| `src/store.tsx` | Where data is kept. Replace this to connect ERPNext |
| `src/screens/`, `src/ui/` | Each role's home page and shared parts |

Store builds use Expo's build service and need an Expo account: `npx eas-cli build --profile preview`.
