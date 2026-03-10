# Jobsite Photo + AI Progress Logger

Mobile app for capturing jobsite photos, voice notes, and automatically structuring them into progress logs via AI extraction.

**Stack:** React Native (Expo) · TypeScript · Zustand · expo-av · expo-location · expo-image-picker

---

## Setup

```bash
npm install
npx expo start        # i = iOS, a = Android
npm test              # unit tests
```

> Before demo: replace `ENDPOINT_URL` in `services/connectors/httpConnector.ts` with your [webhook.site](https://webhook.site) URL.

---

## User Flow

```
Capture → Voice → Review → Export
```

| Screen | What happens |
|---|---|
| **Capture** | Take/pick photo, auto-capture GPS + timestamp, location toggle |
| **Voice** | Record audio OR type text (mic fallback) |
| **Review** | AI extracts structured log, user edits fields, validation runs |
| **Export** | Upload to HTTP + Procore connectors, or save as Pending (offline) |

---

## Architecture

```
app/ (screens)
  capture.tsx → voice.tsx → review.tsx → export.tsx
        ↓
store/useLogStore.ts        ← draft → committed entries + upload queue
        ↓
services/
  location.ts               ← GPS with graceful degradation
  transcription.ts          ← mock Whisper / typed fallback
  extraction.ts             ← rule-based NLP → StructuredLog
  validation.ts             ← field validation layer
  connectors/
    httpConnector.ts        ← POST to real HTTP endpoint
    procoreConnector.ts     ← mock Procore API stub
```

---

## Permissions

| Permission | Where used | Fallback |
|---|---|---|
| `CAMERA` | `capture.tsx` — take photo | Gallery picker |
| `MEDIA_LIBRARY` | `capture.tsx` — pick from roll | Camera only |
| `LOCATION` (foreground) | `capture.tsx` — GPS | Shows "Location unavailable"; toggle to disable |
| `MICROPHONE` | `voice.tsx` — record audio | Typed text input |

All permissions are requested at the point of use (not on launch). Denial shows an alert with a graceful fallback path.

---

## How Connectors Work

Every connector implements `DestinationConnector`:

```ts
interface DestinationConnector {
  name: string;
  upload(media: { photoUri: string | null }, metadata: LogEntry): Promise<UploadResult>;
}
```

**HttpConnector** — POSTs the full JSON payload to `ENDPOINT_URL`. Replace the URL in `httpConnector.ts` with any webhook receiver (webhook.site, requestbin, local Express server).

**ProcoreConnector** — maps `StructuredLog` fields to Procore's Observations schema and simulates an API call with realistic latency. Returns a mock `PROC-{id}`. In production, swap the `console.log` for a real `fetch` call with an OAuth token.

Adding a new destination = create a new file that implements `DestinationConnector` and add it to the `CONNECTORS` array in `export.tsx`.

---

## Offline Mode

Entries saved with "Save as Pending" have `uploadStatus: "pending"`. The `useLogStore.pendingEntries()` selector returns all unsent entries — ready to be picked up by a background sync job or retried manually.

---

## Tradeoffs

- **Rule-based extraction** instead of LLM — deterministic, no API key needed, works offline. Swap `extractStructuredLog()` for an LLM call to improve accuracy on ambiguous text.
- **Mocked transcription** — simulates Whisper latency. Replace `transcriptionService.transcribe()` with `POST /v1/audio/transcriptions` to go live.
- **In-memory store** — no SQLite. For production, wrap the Zustand store with `expo-sqlite` or MMKV for true local persistence across app restarts.

