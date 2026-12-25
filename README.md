# Leads Analyzer web app

The web app for the Leads Analyzer engine. It's a separate project and never calls the engine directly: it talks to your layer in between.

## Run it

Needs Node 22.22 or newer.

```bash
npm install
npm run dev
```

With no `.env`, it runs on made-up sample data. **Google Workspace** signs you in as an owner in two teams, so you see the team picker. **Microsoft 365** and **Okta** sign you in as a reviewer in one team, so you skip it. Restarting puts the sample data back.

```bash
npm run typecheck
npm test
npm run build
```

## Where things are

| Path | What it holds |
| --- | --- |
| `shared/contract.ts` | Every shape and rule the UI relies on: leads, teams, roles, permissions |
| `server/utils/backend.ts` | The one interface between this app and your layer |
| `server/utils/httpBackend.ts` | Calls your layer. The paths are a proposal; change them here only |
| `server/utils/sampleBackend.ts` | The same interface on sample data |
| `server/routes/auth` | Signing in with Google, Microsoft and Okta |
| `server/routes/connect` | Connecting a mailbox, separately from signing in |
| `app/assets/css/tokens.css` | Colours, shadows and motion. Each of the seven steps owns a colour |

## Connect your layer

Copy `.env.example` to `.env`, then set `NUXT_API_BASE` and `NUXT_API_TOKEN`.

`leads-analyzer-api` only covers leads and runs so far. In development, set `NUXT_API_COVERS=leads` to use it for those and keep the sample people, teams and one-click sign-in. Without that setting, sample data switches off as soon as `NUXT_API_BASE` is set, and it's always off in production unless you turn it on.

While a run is going, the browser keeps one connection open and the server sends each change down it (server-sent events). Host this app somewhere that keeps long connections open, not on short-lived serverless functions.

The browser only talks to this app's own `/api` routes. They check who is signed in and what their role allows, then call your layer. Your layer should accept calls only from this app.

The full list of calls, how they map to the engine, and what the engine needs first are in [`docs/layer-api.md`](docs/layer-api.md).

## Set up sign-in

Register an app with each provider and add both redirect URLs: `https://your-domain/auth/<provider>` and, for Google and Microsoft, `https://your-domain/connect/<provider>`.

- **Google:** in Google Cloud, set the app's audience to **Internal** so only your Workspace can use it.
- **Microsoft:** register a single-tenant app and use your own tenant ID. The app refuses `common`, because a shared tenant lets outside accounts in.
- **Okta:** create a web app and copy its domain, client ID and secret.

The provider icons are stand-ins. Google and Microsoft both publish official sign-in button artwork; use that before launch.

## Mailboxes

Signing in never grants access to mail. People connect their mailbox separately, and the first permission only allows sending. Tracking replies is a second, optional permission that can read mail.

The mailbox tokens go straight to your layer through `connectMailbox`. Store them encrypted, and never send them back to this app.

## Built so far

Every screen in the design works on sample data: sign-in, team picker, dashboard, leads, new lead, live run, email review and the team page.

In the sample, a run takes about 25 seconds, results are invented, and nothing is really sent. The app says so on screen. A new lead scores 72, so a pass mark of 75 or more shows a run that stops early.
