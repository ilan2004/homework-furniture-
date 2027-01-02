# Staff app: roles and plan

The phone app for Homework's own staff, in `mobile/`. iOS and Android from one code base (React Native, Expo).

**State on 2 January 2027:** all five roles work on demo data kept on the phone. It is not connected to ERPNext yet.

## Roles

| Role | Opens on | Can do | Cannot see |
|---|---|---|---|
| Owner | Dues and late orders, all showrooms | Everything except workshop stages and handover | – |
| Showroom sales | Own showroom's orders | Quote, confirm with advance, record payment, write a WhatsApp update | Other showrooms |
| Production manager | Stopped work, new orders, orders with no truck | Send to cutting, clear problems, book the truck | Money, phone, address |
| Workshop | The next piece at their own stage | Start, finish, report a problem | Money, phone, address, other stages |
| Delivery crew | Today's drops | Call, map, collect balance, photo, signature | Orders not on their truck |

Accounts, purchase and stock staff stay on ERPNext in the browser for now.

The table lives in `mobile/src/domain/roles.ts`. Hiding things on a phone is not security: ERPNext must enforce the same table when we connect.

## Rules to confirm with Homework

These are our assumptions:
1. Balance must be recorded before handover, except for business customers on account.
2. Sales staff see only their own showroom.
3. Production does not see prices.
4. A reported problem stops the piece until production clears it.
5. Orders start with an advance; the app suggests half.
6. Delivery promises are 15, 30, 45 or 60 days.

## Keep ERPNext or start again?

**Keep it, as the engine.** It already does GST invoices, stock, accounts and manufacturing. Rewriting those would take far longer than the app and add risk in the accounts.

Its screens are the weak part, so staff who use phones should never need them. If office staff also struggle, build a separate web front end over the same ERPNext data, one screen at a time.

## Next steps

1. Show the app to Homework and correct the roles and rules.
2. Add a small mobile API to the `homework_furniture` ERPNext app: roles, sign-in and one endpoint per action in `mobile/src/domain/actions.ts`.
3. Replace `mobile/src/store.tsx` with calls to that API. The workshop needs it to cope with poor signal.
4. Test on real phones, then release to testers through TestFlight and Google Play.
5. Notifications: late order, stopped work, new drop.

## Before the stores

- An Apple Developer account and a Google Play Console account, ideally in the company's name.
- App ID `in.homeworkliving.staff`. It cannot change after the first release, so agree it first.
- A privacy policy page, because the app handles customer names, phone numbers, photos and signatures.
- For staff only, consider Apple's unlisted or custom app distribution and a private app on Google Play.

## Known limits

- A batch moves as one: 24 chairs cannot be half polished.
- A quotation holds one product. Size does not change the price.
- Fabric and polish names and colours are invented, except products and list prices, which came from the website.
- There is one delivery crew.
- Malayalam and Hindi are first drafts and need a native reader. Rule messages, product names and notes stay in English.
