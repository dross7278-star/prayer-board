# PrayerSpace prototype

A responsive prayer board demonstration for browsers, Android, and iPhone.

## Browser

Open `index.html` in a browser; no installation is needed.

## Android and iPhone

The `mobile` folder contains an Expo/React Native prototype. Install a supported Node.js version (Expo SDK 58 requires Node.js 22.13 or newer in the 22.x line), then run:

```powershell
cd mobile
npm install
npm start
```

Install Expo Go on your Android phone or iPhone, connect the phone and computer to the same network, and scan the QR code shown by Expo. Android users can scan in Expo Go; iPhone users can use the Camera app. Simulator and emulator options are available through the Expo CLI. A standalone app-store build, developer accounts, signing, and store submission are not included.

Switch between sample boards and themes, add a generalized prayer, acknowledge a prayer, and move cards between the prayer wall and answered prayers. Changes exist only in memory and are lost on refresh or app restart. The browser and mobile demos do not share data.

**Demo only:** Use fictional or already generalized requests. This prototype does not provide accounts, storage, AI privacy screening, moderation, access controls, or secure anonymous submissions. It must not be used for real or sensitive prayer requests.

## Live-app foundation (not deployed)

The `supabase` folder contains an initial database migration and local PostgreSQL-compatible tests. Group submissions require manual privacy confirmation and moderator approval; moderators and admins can see anonymous submitters, while other members cannot. Personal-board submissions are approved immediately. Confirmation is not automatic privacy screening.

Run the foundation tests with `cd supabase`, `npm install`, and `npm test`. The current website and mobile prototype are not connected to this database. Supabase setup, authentication screens, invitation and moderation interfaces, production privacy and security testing, deployment, and app-store builds remain necessary before real use.
