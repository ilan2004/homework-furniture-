# Staff app: roles and plan

The phone app for Homework's own staff, in `mobile/`. iOS and Android from one code base (React Native, Expo).

**State on 2 January 2027:** all five roles sign in with their ERPNext login and work on live ERPNext data. Tested in a browser against a test ERPNext, not yet on real phones. A demo that needs no login is still in the app.

## Roles

| Role | Opens on | Can do | Cannot see |
|---|---|---|---|
| Owner | Dues and late orders, all showrooms | Everything except workshop stages and handover | – |
| Showroom sales | Own showroom's orders | Quote, confirm with advance, record payment, write a WhatsApp update | Other showrooms |
| Production manager | Stopped work, new orders, orders with no truck | Send to the workshop, clear problems, book the truck | Money, phone, address |
| Workshop | The next piece at their own stage | Start, finish, report a problem | Money, phone, address, other stages |
| Delivery crew | Today's drops | Call, map, collect balance, photo, signature | Orders not on their truck |

Accounts, purchase and stock staff stay on ERPNext in the browser for now.

The phone shows only what ERPNext sends, and ERPNext checks every step again. The table is in `homework_furniture/mobile/roles.py`, with a copy in `mobile/src/domain/roles.ts` that decides what to show.

## Add a staff member

In ERPNext, as an administrator:

1. Create a **User** with a name and a password.
2. Tick one role: **Homework Owner**, **Homework Sales**, **Homework Production**, **Homework Workshop** or **Homework Delivery**.
3. Under **Homework Phone App**, choose the **Showroom** for sales staff or the **Workshop Stage** for workshop staff.

These roles open the phone app and nothing else in ERPNext. Add ordinary ERPNext roles only for people who also work at a desk.

- **Lost phone:** open **Homework Phone Login** and delete that row, or change the person's password.
- **Someone leaves:** untick **Enabled** on their User. Their phone stops at once.
- **Who did what:** **Homework Phone Action** lists every step taken from a phone and the documents it made.

## What each step makes in ERPNext

| In the app | In ERPNext |
|---|---|
| Save quotation | Customer if new, submitted Quotation with one or more pieces at today's list price |
| Customer said yes, Create order | Address, Sales Order, Payment Entry for the advance |
| Record payment | Payment Entry, submitted |
| Send to workshop | Work Order, and its materials moved to Work In Progress |
| Start, Finished, Problem | Job Card. After the last stage the piece goes into Finished Goods |
| Book the truck | Date and crew on the Sales Order |
| Hand over | Delivery Note with photo, name and signature |

Accounts still makes the GST invoice in ERPNext, from the Delivery Note or Sales Order.

The order page shows what has happened to the order: stages from the Job Cards and each Payment Entry, whether it was booked on the order or its invoice. The owner's chart adds up all customer Payment Entries per week, Monday to Sunday.

## What ERPNext needs first

- **Products:** an Item with a price in the selling price list. The app hides items without one.
- **Recipes:** a default BOM with workshop stages, or the piece cannot be sent to the workshop.
- **Stock:** enough material, or ERPNext refuses and the app says what is short.
- **Fabrics and polishes:** the **Homework Swatch** list, name and colour.
- **Showrooms:** the **Branch** list. Orders made at a desk need the Showroom field filled in, or sales staff will not see them.
- **Customers on account:** tick **Deliver Before Full Payment** on the Customer.
- **Payments:** UPI, Cash, Credit Card and Wire Transfer go to the account set on that Mode of Payment, or else the company's default bank or cash account.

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

## Sign-in and safety

- The password is used once and never kept. Each phone gets its own key, held in the phone's keychain and stored in ERPNext only as a hash.
- The key opens only the phone app's own addresses. It ends after 60 idle days, a password change or **Sign out**.
- Signing out wipes customers' details from the phone.
- Accounts with two-step login cannot use the app yet.
- Without signal the app shows the last data it had and refuses changes. If an answer gets lost, trying the same step again cannot record it twice.

## Next steps

1. Update the demo server (`deploy/README.md`) and try the app on real phones.
2. Confirm the rules above with Homework.
3. Enter the real items, recipes, swatches and staff.
4. Release to testers through TestFlight and Google Play.
5. Notifications: late order, stopped work, new drop.

## Before the stores

- An Apple Developer account and a Google Play Console account, ideally in the company's name.
- App ID `in.homeworkliving.staff`. It cannot change after the first release, so agree it first.
- A privacy policy page, because the app handles customer names, phone numbers, photos and signatures.
- For staff only, consider Apple's unlisted or custom app distribution and a private app on Google Play.

## Known limits

- A batch moves as one: 24 chairs cannot be half polished.
- Size does not change the price. Discounts are made in ERPNext.
- The app adds 18% GST to the price it shows while quoting. ERPNext works out the real tax.
- Workshop staff cannot work without signal.
- A part-delivered order stays open in the app until all of it is delivered.
- In the demo, fabrics and polishes are invented. Products and list prices came from the website.
- Malayalam and Hindi are first drafts and need a native reader. Rule messages, product names and notes stay in English.
