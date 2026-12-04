# MediGuide

A mobile-first healthcare navigation and care-comparison platform prototype. The React app is a self-contained, interactive demo; its hospital names, fees, reviews, appointments, medical readings, doctor profiles and maps are **fictional sample data**. Nothing in the browser demo is a live hospital listing, medical record, booking or medical recommendation.

## What is included

- Patient workspace with care comparisons, appointments, example health trends and prescription reminders.
- Hospital directory filters, a comparison table, feedback/issue forms and a demo appointment request flow.
- Role-preview selector for patient, hospital staff, doctor and super admin dashboards.
- Health records demo with local-only file selection, example trend chart and reference-range caveats.
- Safety-first assistant preview with local visit-summary notes, emergency warning guidance and browser speech recognition.
- Floor selector, illustrative indoor map, route planner and browser text-to-speech directions.
- Express API with MongoDB/Mongoose models, JWT authentication, account roles, consent and audit events, verified-provider visibility, appointment workflows, encrypted medical-document storage, and doctor-authorized prescription endpoints.

## Requirements

- Node.js 20+ and npm
- MongoDB 7+ (local or managed)

## Run locally

```powershell
npm install
npm run dev
```

The frontend is served at `http://localhost:5173`. To run the API in a second terminal:

1. Copy `.env.example` to `.env` and set `MONGODB_URI`, a random `JWT_SECRET` of at least 32 characters, and `CLIENT_ORIGIN`.
2. Generate a 32-byte file-encryption key, base64 encoded:

   ```powershell
   $bytes = [byte[]]::new(32)
   [Security.Cryptography.RandomNumberGenerator]::Fill($bytes)
   [Convert]::ToBase64String($bytes)
   ```

3. Set that value as `MEDICAL_DATA_KEY` in `.env`, then run:

   ```powershell
   npm run server
   ```

The API listens on `http://localhost:4000`. No credentials or real patient information are included. Never commit `.env`. For a production deployment, use a managed secrets vault, HTTPS, a restricted database network, backups and key rotation.

Create the first administrator through the one-time bootstrap script (never through public sign-up): set `ADMIN_NAME`, `ADMIN_EMAIL` and a unique `ADMIN_PASSWORD` of at least 16 characters in the protected environment, then run `npm run create-admin`. Remove the bootstrap password from the environment after it completes. Public registration cannot create administrator accounts.

## Build and preview

```powershell
npm run build
npm run preview
```

## API overview

JSON errors use `{ "error": "..." }`. Protected endpoints require `Authorization: Bearer <JWT>`. Registration requires explicit acceptance of privacy notice version `1.0`. Public provider listings return verified hospitals and verified doctors only. Hospital sign-up creates a pending registration; only a super-admin can approve it.

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/health` | Public | API health |
| POST | `/api/auth/register` | Public | Create patient, hospital or doctor account; body: `name`, `email`, `password` (12+ chars), `role`, `consent.privacyNoticeVersion` |
| POST | `/api/auth/login` | Public | Authenticate and return a short-lived JWT |
| GET | `/api/hospitals?type=government&department=Cardiology` | Public | Search verified providers |
| GET | `/api/hospitals/:id` | Public | Read one verified hospital |
| POST | `/api/hospitals/register` | Hospital | Submit a hospital for verification |
| PATCH | `/api/hospitals/:id` | Hospital owner / admin | Update facilities, departments or estimates; admin may change verification status |
| GET | `/api/hospitals/:id/doctors` | Public | List verified doctors |
| GET | `/api/doctors/:id` | Public | Read one verified doctor profile |
| POST | `/api/doctors/register` | Hospital | Add a doctor account to an owned hospital for credential review |
| PATCH | `/api/doctors/:id` | Hospital owner / doctor / admin | Update profile specialties, consultation fee or future availability |
| PATCH | `/api/doctors/:id/verification` | Admin | Approve or revoke a doctor profile |
| GET | `/api/admin/doctors/pending` | Admin | List doctor profiles awaiting credential review |
| POST | `/api/appointments` | Patient | Request a slot for a verified hospital/doctor; the hospital must confirm availability |
| GET | `/api/appointments` | Authenticated | List the caller's role-scoped appointments |
| POST | `/api/appointments/:id/status` | Hospital / doctor / admin | Confirm, cancel or complete an authorized appointment; optional queue fields require hospital queue tracking |
| POST | `/api/records` | Patient | Multipart `file` + optional `title`; PDF/JPEG/PNG, 10 MB maximum; encrypted at rest |
| GET | `/api/records` | Patient / treating doctor | Read record metadata; doctor access requires a confirmed/completed care relationship |
| GET | `/api/records/:id/download?patient=<id>` | Patient / treating doctor | Download a document after ownership or explicit patient consent and care-relationship checks |
| POST | `/api/prescriptions` | Verified doctor | Create a prescription for a patient with a confirmed/completed care relationship |
| GET | `/api/prescriptions` | Patient / authorized doctor | Read authorized prescriptions |
| POST | `/api/hospitals/:id/reviews` | Patient | Review after a completed appointment |
| GET | `/api/hospitals/:id/reviews` | Public | Read ratings and provider responses without patient identifiers |
| POST | `/api/hospital/reviews/:id/respond` | Hospital / admin | Add an authorized provider response |
| POST | `/api/hospitals/:id/complaints` | Patient | File a categorized service complaint |
| GET | `/api/hospital/complaints` | Hospital / admin | Read complaints for the caller's provider scope |
| POST | `/api/hospital/complaints/:id/respond` | Hospital / admin | Respond to an authorized complaint |
| POST | `/api/assistant/summary` | Patient | Create a structured, non-diagnostic visit summary |
| POST | `/api/consent` | Authenticated | Grant or withdraw processing consent; record sharing is scoped to a doctor account |
| GET | `/api/profile` | Authenticated | Read the caller's own profile, emergency contacts and insurance details |
| PATCH | `/api/profile` | Patient | Update emergency contacts and insurance details |
| GET | `/api/admin/hospitals/pending` | Admin | Review pending hospital registrations |

Set `CLIENT_ORIGIN` to the exact frontend origin(s), comma-separated. API routes are under `/api`. When deploying the frontend and API separately, configure your reverse proxy to forward `/api` requests to the API service.

## Integrations and production readiness

The browser demo uses Recharts and browser-native speech APIs when available. It does **not** make LLM, maps, OCR, QR scanning, payment, SMS or push-notification calls. The API intentionally returns `ocrStatus: "not_configured"` and uses a structured template for visit summaries. Connect only reviewed providers after configuring consent, data-retention controls, contractual safeguards, safety review and secure secret management. Do not send identifiable health data to a model or third party by default.

Before production, add automated tests, schema migrations, account recovery and MFA, refresh-token/session revocation, provider credential verification workflows, verified-price provenance and expiry, consent-scoped record sharing and withdrawal enforcement, MongoDB encryption at rest for all database fields, encrypted backups and key rotation, immutable/retained audit logging, monitoring, rate-limit tuning, vulnerability review, disaster recovery, and a tested incident response process. The demo UI role selector is for presentation only; server-side authorization is authoritative.

## Privacy and compliance

This starter is not a compliance certification or legal advice. Before processing real Indian health data, obtain specialist review for applicable requirements, including the Digital Personal Data Protection Act and rules in force, the Information Technology Act/SPDI Rules where applicable, ABDM/ABHA requirements if integrating with the ecosystem, medical-device/telemedicine rules where applicable, and relevant state/sector obligations. Minimize collected data, document purposes and retention, obtain valid consent, provide access/correction/erasure and grievance processes, establish breach handling, and ensure the deployment and vendors meet current legal requirements. Do not place real patient records in the demo.

## Structure

```text
src/
  App.jsx          Responsive application and demo workflows
  index.css        Mobile-first UI styles
  main.jsx         React entry point
server/
  index.js         Express API, authentication and route handlers
  models.js        Mongoose schemas
.env.example       Local server configuration template
```
