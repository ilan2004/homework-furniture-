# Homework Staff app

React Native (Expo SDK 58). Roles and plan: [docs/03-mobile-app.md](../docs/03-mobile-app.md).

    npm install
    npm start          # scan the QR code with the Expo Go app
    npm test           # roles and business rules
    npm run typecheck

Sign in with an ERPNext username and password, or tap **Try the demo** for invented data kept on the phone. ERPNext needs the `homework_furniture` app from this repository, version with `mobile/`.

Set the ERPNext address when building, so staff never type it:

    EXPO_PUBLIC_ERP_URL=https://erp.example.com npm start

For store builds, set the same variable on the Expo project with `npx eas-cli env:create`. Without it, the sign-in page asks for the address. It must be https, except a developer's own network while running `npm start`.

| Folder | Holds |
|---|---|
| `app/` | Pages (file name = address) |
| `src/domain/` | Roles, rules and actions. No screens, fully tested |
| `src/api.ts` | Calls to ERPNext (`homework_furniture/mobile/`) |
| `src/store.tsx` | Sign-in, saved copy, live and demo modes |
| `src/screens/`, `src/ui/` | Each role's home page and shared parts |

Store builds use Expo's build service and need an Expo account: `npx eas-cli build --profile preview`.

Server tests, on a fresh demo site after `homework_furniture.demo.phone_users`:

    bench --site <site> run-tests --lightmode --module homework_furniture.tests.test_mobile

`tests/test_mobile_login.py` tests sign-in over HTTP; its first lines say how.
