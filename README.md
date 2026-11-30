# Serventica Partner App

The official field-service technician and delivery partner mobile application for the **Serventica** on-demand services platform. Built with **React Native** and **Expo SDK 58**, designed for high-reliability field execution, live radar dispatching, turn-by-turn navigation, and doorstep OTP verification.

---

## 🎉 Today's Update — Hyperlocal Nearest-Partner Dispatch Engine

We have successfully achieved end-to-end **orderable services with hyperlocal nearest-partner wave dispatching**:
- **Nearest-Partner Search**: When a customer places an order, the dispatch engine searches for the nearest online partner within the service location radius.
- **Automatic Cascade on Pass/Timeout**: If the nearest partner taps **PASS** or lets the dispatch wave expire, the engine automatically advances to the next nearest available partner in the area, continuing wave-by-wave until a partner accepts.
- **Atomic Acceptance & Live Navigation**: Once a partner taps **ACCEPT JOB NOW**, the order is atomically locked to that partner, the customer's booking updates in real time, and the partner is guided to the doorstep via Mapbox Live GPS.

### Relevant Screenshots

| Partner Dispatch Wave 1 | Partner Active Job (Mapbox GPS) | Customer Assigning Partner | Customer Upcoming Bookings | Customer Booking Confirmed |
| :---: | :---: | :---: | :---: | :---: |
| ![Partner Dispatch Wave 1](docs/screenshots/partner-dispatch-wave1.jpg) | ![Partner Active Job Mapbox](docs/screenshots/partner-active-job-mapbox.jpg) | ![Customer Assigning Partner](docs/screenshots/customer-assigning-partner.jpg) | ![Customer Upcoming Bookings](docs/screenshots/customer-upcoming-bookings.jpg) | ![Customer Booking Successful](docs/screenshots/customer-booking-successful.jpg) |

<details>
<summary>Other Images (Customer App UI & Booking Flow)</summary>

| Home (AC & Appliance) | Home (Electrician) | Home (Painting) | Home (Helping Hand) |
| :---: | :---: | :---: | :---: |
| ![Home AC](docs/screenshots/customer-home-ac.jpg) | ![Home Electrician](docs/screenshots/customer-home-electrician.jpg) | ![Home Painting](docs/screenshots/customer-home-painting.jpg) | ![Home Helping Hand](docs/screenshots/customer-home-helping-hand.jpg) |

| Review Booking | Completed Bookings | Cancelled Bookings | Customer Login |
| :---: | :---: | :---: | :---: |
| ![Review Booking](docs/screenshots/customer-review-booking.jpg) | ![Completed Bookings](docs/screenshots/customer-completed-bookings.jpg) | ![Cancelled Bookings](docs/screenshots/customer-cancelled-bookings.jpg) | ![Customer Login](docs/screenshots/customer-login.jpg) |

</details>

---

## 🚀 Key Features

### 1. 🔐 Authentication & Session Management
- **Phone Number + OTP Verification**: Frictionless mobile login with Supabase Auth.
- **Dedicated Test Bypass**: Built-in developer bypass numbers and fixed OTPs for instant offline and simulator testing without SMS gateway costs.
- **Persistent Session Recovery**: Secure token storage via `@react-native-async-storage/async-storage`.

### 2. 📋 9-Step Onboarding & Approval Pipeline
- Multi-step draft-safe technician onboarding with local offline caching and Supabase synchronization:
  1. **Basic Details**: Full name, secondary contact, language proficiency.
  2. **Experience & Category**: Trade discipline and years of active field practice.
  3. **Service Specializations**: Fine-grained sub-service capabilities selection.
  4. **Tools & Equipment**: Toolkit readiness verification.
  5. **Vehicle & Mobility**: Vehicle type (two-wheeler, four-wheeler, bicycle, none) and plate numbers.
  6. **Identity & Document Uploads**: Aadhaar, PAN card, and driving license attachments.
  7. **Base Location & Geofence**: GPS-pinned operating coordinates and service coverage radius (in km).
  8. **Banking & Payout Setup**: Bank account number, IFSC, and UPI VPA verification.
  9. **Summary & Final Submission**: Complete verification review before review submission.
- **Lifecycle Status Engine**: Transitions through `DRAFT` ➔ `SUBMITTED` ➔ `UNDER_REVIEW` ➔ `ACTION_REQUIRED` ➔ `TRAINING_REQUIRED` (video orientation + safety quiz) ➔ `APPROVED`.

### 3. 📡 Live Duty Presence & Heartbeat Radar
- **One-Tap Duty Toggle**: Instantly go "Online" to join the dispatch pool or "Offline" to rest.
- **Foreground GPS Heartbeat**: Periodically broadcasts live technician coordinates to Supabase PostGIS for geo-proximity dispatch ranking.

### 4. ⚡ Wave Dispatch & Incoming Offer Alerts
- **Realtime Push Offers**: Instant order dispatch alerts using Supabase Realtime Broadcast and Postgres Change streams.
- **Auditory & Haptic Feedback**: Wave audio chime (`assets/dispatch-chime.wav`) and vibrating countdown timer.
- **Race-Condition Protection**: Atomically locked RPC acceptance (`accept_partner_dispatch`) ensuring single-partner assignment.

### 5. 🗺️ Mapbox Navigation & Doorstep OTP
- **Route Guidance**: Mapbox directions integration calculating real-time driving routes, turn distance, and estimated time of arrival (ETA).
- **Doorstep Security**: Secure 4-digit customer doorstep OTP verification before service commencement and job completion.

### 6. 💰 Earnings Hub & Payout History
- Real-time earnings summary (today, this week, total completed orders).
- Completed job history with itemized earnings and tip breakdowns.
- Payout transaction logs and bank settlement timeline.

---

## 🛠️ Tech Stack

- **Framework**: [Expo SDK 58](https://expo.dev/) (React Native 0.88.1, React 19)
- **Language**: TypeScript 6.0
- **Backend & Database**: [Supabase](https://supabase.com/) (PostgreSQL, Realtime, Auth, Storage)
- **Maps & Directions**: Mapbox Directions API & React Native Maps
- **State Management & Persistence**: React Context API + AsyncStorage
- **Icons**: [Lucide React Native](https://lucide.dev/)
- **Monitoring**: [Sentry for React Native](https://sentry.io/)

---

## 📁 Project Structure

```text
serv-partner/
├── assets/                  # App icons, splash screens, audio alerts (chime)
├── scripts/                 # Operational CLI utilities
│   ├── set-partner-status.js       # Admin script to advance partner approval state
│   └── verify-all-phases-engine.js # Automated verification suite for all 9 steps
├── src/
│   ├── components/          # Reusable UI components
│   │   ├── chat/            # In-app customer-partner messaging modal
│   │   ├── dispatch/        # IncomingOfferModal & DoorstepOtpModal
│   │   ├── earnings/        # RateCardModal & financial cards
│   │   ├── navigation/      # MapboxNavigationCard & PartnerBottomTabs
│   │   ├── onboarding/      # Step layout & individual onboarding step components
│   │   └── profile/         # EditProfileModal
│   ├── context/             # AuthContext & global state providers
│   ├── screens/             # Primary app screens
│   │   ├── ActiveJobScreen.tsx
│   │   ├── PartnerApplicationStatusScreen.tsx
│   │   ├── PartnerDashboardScreen.tsx
│   │   ├── PartnerEarningsScreen.tsx
│   │   ├── PartnerLoginScreen.tsx
│   │   ├── PartnerOnboardingScreen.tsx
│   │   ├── PartnerOtpScreen.tsx
│   │   ├── PartnerPayoutsHistoryScreen.tsx
│   │   ├── PartnerProfileScreen.tsx
│   │   ├── PartnerTaskHistoryScreen.tsx
│   │   ├── PartnerVerificationScreen.tsx
│   │   └── PartnerWelcomeScreen.tsx
│   ├── services/            # Supabase API services
│   │   ├── alert.service.ts
│   │   ├── auth.service.ts
│   │   ├── chat.service.ts
│   │   ├── dispatch.service.ts
│   │   ├── earnings.service.ts
│   │   ├── onboarding.service.ts
│   │   ├── onboarding-draft.service.ts
│   │   └── presence.service.ts
│   └── types/               # TypeScript interfaces & domain types
├── supabase/                # Database migrations & RLS policies
├── App.tsx                  # Root application entry & navigation coordinator
├── app.json                 # Expo application configuration
└── package.json             # Dependencies and scripts
```

---

## ⚙️ Getting Started

### Prerequisites

- **Node.js** (v18 or higher recommended)
- **npm** or **bun**
- **Android Studio / ADB** (for Android physical device or emulator testing)
- **Expo Go** app on your physical device (or development build)

### 1. Installation

Clone the repository and install dependencies:

```bash
cd serv-partner
npm install
```

### 2. Environment Variables

Create a `.env` file in the project root:

```env
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN=your-mapbox-token
EXPO_PUBLIC_APP_PORT=8082
```

### 3. Run Development Server

```bash
# Start Metro bundler on port 8082
npm start

# Or run with Expo tunnel (for remote testing over Wi-Fi/cellular)
npm run start:tunnel

# Run directly on connected Android device/emulator
npm run android

# Reverse ports for USB-connected Android device
npm run reverse
```

> **Tip for USB Physical Android Devices:** Run `./reconnect.bat` to automatically verify ADB connection, reverse ports `8081` and `8082`, and launch the app.

---

## 🧪 Test Credentials

For local development and QA without incurring SMS gateway charges, use the internal test numbers and fixed OTPs:

| # | Phone Number | Fixed OTP | Target Role / Persona |
| :-: | :--- | :--- | :--- |
| 1 | `9876543210` | `123456` | Master Test Partner (Default, Active) |
| 2 | `9876543211` | `112233` | Electrician Specialist Partner |
| 3 | `9876543212` | `223344` | Plumbing Technician Partner |
| 4 | `9876543213` | `334455` | AC & Appliance Care Specialist |
| 5 | `9876543214` | `445566` | Deep Cleaning & Hygiene Partner |
| 6 | `9876543218` | `889900` | Fresh Partner (Starts at Onboarding Step 1) |
| 7 | `9876543219` | `990011` | Fresh Partner (Starts at Onboarding Step 1) |

---

## 🛠️ Operations & QA Scripts

Advance or test partner onboarding statuses directly via the CLI:

```bash
# Transition partner to orientation training
node scripts/set-partner-status.js 9876543218 TRAINING_REQUIRED

# Approve partner application
node scripts/set-partner-status.js 9876543218 APPROVED

# Request document updates with reason
node scripts/set-partner-status.js 9876543218 ACTION_REQUIRED "Aadhaar photo is blurry. Please re-upload."

# Run end-to-end multi-phase onboarding verification
node scripts/verify-all-phases-engine.js
```

---

## 🛡️ Code Quality & Verification

Before committing changes, always run the typecheck and linter:

```bash
# Typecheck
npx tsc --noEmit

# Lint
npm run lint
```

---

## 📄 License

Internal proprietary software developed for **Serventica**. All rights reserved.
