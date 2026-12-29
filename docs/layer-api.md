# API for the layer in front of the engine

What the web app expects once `NUXT_API_BASE` is set. `leads-analyzer-api` provides the leads, runs, dashboard and email calls. Sending emails, people, teams and mailboxes are still to come. The exact shapes are the TypeScript types in `shared/contract.ts`, and the calls are in `server/utils/httpBackend.ts`. If you'd rather use other paths, change that one file.

Every call carries `Authorization: Bearer <NUXT_API_TOKEN>`. The app has already checked who is signed in and what their role allows. Return `404` when something doesn't exist, and `409` or `422` with `{ "message": "…" }` when a rule is broken. That message is shown to the person as written.

## Leads and runs

A lead is one person at one company, so there is never a second lead for the same person. `companyKey` is the same for everyone at one company, worked out from the website. The lists show one card per company.

| Call | Does | Returns |
| --- | --- | --- |
| `GET /leads` | All leads, newest first | `Lead[]` |
| `POST /leads` | Saves the lead and starts its run. Body: `LeadInput`, `ownerId` and `sender: { name }`, who the email is signed by. `409` when that person at that company is already a lead | `Lead` |
| `GET /leads/same-company?website=` | Everyone we already have at the company with this website | `Lead[]` |
| `PUT /leads/:id/address` | Corrects where the email goes. Needs no new run. Body: `{ email }` | `Lead` |
| `GET /leads/:id/runs` | Every run of the lead, newest first | `RunSummary[]` |
| `GET /leads/:id/runs/:runId` | An earlier run as it was, to read. `startingPoints` is empty | `Run` |
| `GET /leads/:id/run` | Where the run is and what it has found | `Run` |
| `GET /leads/:id/run/events` | Live updates. See below | `Run` events |
| `POST /leads/:id/run` | Runs again, from the start or from a later step. Body: `{ passMark, start, details?, fresh? }`. See below | `Run` |
| `GET /dashboard?team=:id` | The dashboard's numbers and lists | `Dashboard` |

### Running again from a step

`POST /leads/:id/run` takes `{ passMark, start }`. `start` is the step to run from, and every step before it is kept from an earlier run. `Run.startingPoints` lists the steps that can be chosen, with when the evidence was found and the score. It is empty while a run is going.

A run from Research keeps the last finished run’s score, pains, ranking and offer until something they rest on changes. Steps it keeps come back with `reused: true`. Send `fresh: true` to work them out from scratch.

`details` corrects the company or the contact. It has to start from Research, because findings about the wrong person or website can't be kept. For the same reason, `startingPoints` only counts runs with the details the lead has now. Every run keeps the details it was started with.

Refuse with `409` and a message when an earlier step has no saved result, or when `start` comes after Qualify and the saved score is under the pass mark. Steps that were kept have `reused: true`.

### Live updates

`GET /leads/:id/run/events` answers with server-sent events (`text/event-stream`). Nothing polls.

- Send the whole `Run` as `data:` when someone connects, and again each time it changes. A dropped connection then never leaves a screen out of date.
- Close the stream after sending a run that has ended.
- Send a comment line at least every 30 seconds, so proxies keep the connection open.
- Return `404` before the stream opens if the lead doesn't exist.

The web app passes the stream on to the browser and closes it every five minutes. The browser reconnects by itself, and the web app checks the person's access again each time.

A `Run` can be `queued` while every worker is busy. Its lead still has the status `running`.

## The email

| Call | Does | Returns |
| --- | --- | --- |
| `GET /leads/:id/email?as=:memberId` | The email, signed by that person. `404` until the run finishes | `Review` |
| `GET /leads/:id/email/events?as=:memberId` | Live updates while `job` is set. Same rules as for a run | `Review` events |
| `PUT /leads/:id/email` | Saves edits and sets `checks` to `stale`. Lines that are left out are removed. Body: `{ subject, lines, memberId }` | `Review` |
| `POST /leads/:id/email/check` | Starts checking the edited email, without rewording it. Body: `{ memberId }` | `Review` |
| `POST /leads/:id/email/rewrite` | Starts a new draft from the saved research, then checks it. Body: `{ note, memberId }` | `Review` |
| `POST /leads/:id/email/service` | Starts a new email that leads with another service from the shortlist. Body: `{ name, memberId }` | `Review` |
| `PUT /leads/:id/email/feedback` | Keeps whether someone agrees with a check. `agrees: null` takes it back. Body: `{ draft, check, agrees, reason, memberId }` | `Review` |
| `POST /leads/:id/email/send` | Sends from the person's mailbox. Body: `{ confirmed, memberId }` | `Review` |

A check, a rewrite or a new service answers straight away with `job` set, and carries on by itself. While it runs, refuse every other change with `409`. When it ends, `job` is `null` and the new drafts and checks are part of the run. After a new service, so are its ranking and match. If it fails, leave the email as it was and say why in `problem`.

`confirmations` holds everything a person should look at first: a contact or a fact the research disputes, a sender who shares a name with someone there, a contact email that isn't at the company's own domain or looks like someone else's name, and someone else at the company who has an email too.

`judged` lists the checks on the email as it stands, each with the reader's own `feedback`. It is empty once the email is edited, until it's checked again. Feedback never changes the email or its result. Refuse it with `409` when `draft` isn't the one on screen.

Line ids must change when the wording does, so an edit made on old wording can be refused with `409`.

**Sending must be safe to call twice.** Refuse it unless the checks have passed, every confirmation is in `confirmed`, a mailbox is connected and the email hasn't been sent.

## Where each result comes from in the engine

| In `Run.results` | Engine model | Notes |
| --- | --- | --- |
| `research` | Research report and `RecentSignals` | Both are text, so signals are split into date, text and source. `date` can be just a month, like `2026-12`. A rerun may also include `recheck`: earlier news that was opened again, with `kept` and `gone`, and `compared`: whether anything changed since the last run (`state` is `same`, `changed`, `rules` or `first`), with the `new` news, the news that came `back` after a run that couldn't find it, the news that is `gone` and the `facts` |
| `qualify` | `LeadScore` | Use the total the flow recomputes, not the model's own |
| `pains` | `BuyerPainProfile` | Operational and strategic pains in one list |
| `rank` | `PainPriorityMap` | `impact` is `buyer_impact_score`, `fit` is `service_opportunity_score` |
| `match` | `ServiceRecommendation` | `avoided` is `services_to_avoid` |
| `write` | `OutreachEmail`, once per attempt | One per `write` event |
| `check` | `ValidationResult`, once per attempt | Use the engine's pass rule: every blocking check, and two of the three tone checks. A missed check carries `why`, on every draft |
| `Review.confirmations` | `reviewer_warnings` | One entry per warning, such as a disputed job title or a sender's name matching someone at the lead |
| `Review.judged` | `ValidationResult` and `as_judged` | `overruled` is true when a rule in the code changed what the checker said |
| `EmailLine.trail` | `traced` event | The pain and the sourced finding behind each line, found after the last check |

## Everything else

`/members`, `/invites`, `/teams`, `/services`, `/workspace` and `/settings/sign-in` follow `httpBackend.ts` directly. `PUT /members/:id/mailbox` receives mailbox tokens: store them encrypted and never return them.
