# API for the layer in front of the engine

What the web app expects once `NUXT_API_BASE` is set. The exact shapes are the TypeScript types in `shared/contract.ts`, and the calls are in `server/utils/httpBackend.ts`. If you'd rather use other paths, change that one file.

Every call carries `Authorization: Bearer <NUXT_API_TOKEN>`. The app has already checked who is signed in and what their role allows. Return `404` when something doesn't exist, and `409` or `422` with `{ "message": "…" }` when a rule is broken. That message is shown to the person as written.

## Leads and runs

| Call | Does | Returns |
| --- | --- | --- |
| `GET /leads` | All leads, newest first | `Lead[]` |
| `POST /leads` | Saves the lead and starts its run. Body: `LeadInput` and `ownerId` | `Lead` |
| `GET /leads/:id/run` | Where the run is and what it has found. Asked for every second while it runs | `Run` |
| `POST /leads/:id/run` | Runs again from the start. Body: `{ passMark }` | `Run` |
| `GET /dashboard?team=:id` | The dashboard's numbers and lists | `Dashboard` |

## The email

| Call | Does | Returns |
| --- | --- | --- |
| `GET /leads/:id/email?as=:memberId` | The email, signed by that person. `404` until the run finishes | `Review` |
| `PUT /leads/:id/email` | Saves edits and sets `checks` to `stale`. Body: `{ lines, memberId }` | `Review` |
| `POST /leads/:id/email/check` | Runs the Check step again on the edited email | `Review` |
| `POST /leads/:id/email/rewrite` | Goes back to the Write step. Body: `{ note }` | `Run` |
| `POST /leads/:id/email/send` | Sends from the person's mailbox. Body: `{ confirmed, memberId }` | `Review` |

**Sending must be safe to call twice.** Refuse it unless the checks have passed, every confirmation is in `confirmed`, a mailbox is connected and the email hasn't been sent.

## Where each result comes from in the engine

| In `Run.results` | Engine model | Notes |
| --- | --- | --- |
| `research` | Research report and `RecentSignals` | Both are text today. Signals need splitting into date, text and source |
| `qualify` | `LeadScore` | Use the total the flow recomputes, not the model's own |
| `pains` | `BuyerPainProfile` | Operational and strategic pains in one list |
| `rank` | `PainPriorityMap` | `impact` is `buyer_impact_score`, `fit` is `service_opportunity_score` |
| `match` | `ServiceRecommendation` | `avoided` is `services_to_avoid` |
| `write` | `OutreachEmail`, once per attempt | The flow only keeps the best draft in its state today |
| `check` | `ValidationResult`, once per attempt | Use the engine's pass rule: every blocking check, and two of the three tone checks |
| `Review.confirmations` | `reviewer_warnings` | One entry per warning, such as a disputed job title or a sender's name matching someone at the lead |
| `EmailLine.trail` | Not produced yet | The writer needs to return each line with the pain, signal and source behind it |

## What the engine needs first

1. **Contact email** in the lead payload.
2. **The sender per run**, passed as `sender_name`, `sender_title` and `sender_company`, not read from `.env`.
3. **A progress event** when each step starts and finishes. The flow only prints today.
4. **A separate output folder per run.** Each run clears `output/`, so two at once would overwrite each other.
5. **Entry points** to run only Write and Check, for rewrites and rechecks.

## Everything else

`/members`, `/invites`, `/teams`, `/services`, `/workspace` and `/settings/sign-in` follow `httpBackend.ts` directly. `PUT /members/:id/mailbox` receives mailbox tokens: store them encrypted and never return them.
