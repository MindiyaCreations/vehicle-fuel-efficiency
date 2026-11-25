# FuelTrack

A web app for families to track vehicle fuel, running costs, renewal deadlines and repairs.

## Features

- **Home**: mileage, fuel cost and economy, monthly charts, reminders that need attention, repairs, and a calendar for the selected vehicle.
- **Vehicles**: choose the vehicle you are driving and mark a favourite (remembered on this device).
- **Documents**: search and open vehicle documents (photos or PDFs) and receipts.
- **Fuel Pass**: show a vehicle's fuel pass QR code at the station.
- **Add Bill / History**: record fill-ups and review them. Older bills can be marked as full or partial tanks.
- **Settings**
  - **Vehicles**: add, edit and delete vehicles.
  - **Family**: share your Family ID, join another family, or leave one (up to 10 members).
  - **Calendar**: sync reminders to Google Calendar, or download an `.ics` file for Apple, Outlook and others.
  - **General**: light, dark or system theme, the family's display currency, and sign out. Changing currency relabels saved amounts; it does not convert them.

## How fuel economy is calculated

FuelTrack uses the full-tank method, separately for each vehicle:

```
km/L = distance between two full tanks / all fuel added after the first one, including the second fill
```

- Partial fills count towards the next full tank.
- An interval counts in the month of the full tank that ends it.
- The average is total distance divided by total fuel, so longer intervals weigh more.
- A full tank with no odometer reading, or one that does not fit the readings around it, is skipped; its fuel stays in the interval.
- A vehicle needs at least two full tanks before it has a figure. Bills with no full/partial mark count as full.

## Setup

Requires a current Node.js LTS release and a Firebase project.

1. In Firebase, enable **Google** under Authentication and create a **Firestore** database.
2. Create `.env` in the project root:

   ```
   VITE_FIREBASE_API_KEY=
   VITE_FIREBASE_AUTH_DOMAIN=
   VITE_FIREBASE_PROJECT_ID=
   VITE_FIREBASE_STORAGE_BUCKET=
   VITE_FIREBASE_MESSAGING_SENDER_ID=
   VITE_FIREBASE_APP_ID=
   ```

3. Install and start:

   ```
   npm install
   npm run dev
   ```

### Google Calendar sync

In the Google Cloud project behind your Firebase project:

1. Enable the **Google Calendar API**.
2. Add the scope `https://www.googleapis.com/auth/calendar.events` to the OAuth consent screen.
3. While the consent screen is in testing, add each family member as a test user. Google must verify the app before it is opened to everyone.

Access lasts about an hour and is not stored, so syncing happens when you press the button, not in the background. The `.ics` download needs no setup.

### Firestore collections

| Collection | Contents |
| --- | --- |
| `users` | Profile and `familyId` |
| `families` | `members` and `currency` |
| `vehicles` | Vehicle details, deadlines and document photos |
| `bills` | Fuel fill-ups |
| `repairs` | Repair and maintenance reminders |

Security rules are in `firestore.rules` and `storage.rules`. Publish them with:

```
firebase deploy --only firestore:rules
firebase deploy --only storage
```

### Document storage

Revenue licence, insurance and emission test files (JPG, PNG, WebP or PDF, under 10 MB) upload to Firebase Storage. Turn it on under **Storage** in the Firebase Console, which requires the Blaze plan, then publish `storage.rules`. Until then, photos are compressed into the vehicle record and PDFs cannot be uploaded.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Build to `dist` |
| `npm run preview` | Serve the build locally |
| `npm run lint` | Run Oxlint |

## Deploy

```
npm run build
firebase deploy --only hosting
```
