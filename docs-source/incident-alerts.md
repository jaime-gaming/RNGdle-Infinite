# incident.io alert source and quota protection

The source setup may display **URL, Headers and Body**, not a separate token.
Sorry: the earlier instruction that a separate token was always shown was wrong.
Choose **Query authentication** if available and copy the entire URL, including
`?token=...`, into the Cloudflare Worker secret `INCIDENT_IO_ALERT_EVENTS_URL`.
The full URL is a secret; never post it in Git, browser code, logs, or chat.

Alternatively, for header authentication, store the URL without query parameters
in `INCIDENT_IO_ALERT_EVENTS_URL` and the value from the source's Authorization
header in `INCIDENT_IO_ALERT_EVENTS_TOKEN`. The Worker accepts the token with or
without the `Bearer ` prefix. Other header names or custom payload transforms
are not supported. The Worker sends its own default HTTP alert-event JSON body;
the example Body in incident.io is not a secret to configure in the Worker.
Use a default HTTP alert source, enable an alert route and test it on the provider
side. HTTP success means accepted, not necessarily notified. See
https://docs.incident.io/api-reference/alert-events-v2/create.

Set Worker secrets via the dashboard or `npx wrangler secret put` without putting
values in commands or chat. Deploy the Worker with the `INCIDENT_RATE_LIMIT`
binding and `v2` SQLite Durable Object migration in `wrangler.jsonc`. It fails
closed when authentication or the limiter is missing. The endpoint returns
`not-configured`, `throttled`, or `budget-unavailable-or-exhausted` for a
suppressed report. A provider rejection is HTTP 502 and logs its HTTP status,
without the URL, token, or response body. Inspect `/api/client-errors` in the
browser Network panel without sharing credentials.

The browser sends only allowlisted references, only in production, and suppresses
the same code for five minutes per tab. Worker isolates have a per-IP minute
limit and a per-IP/code cooldown, but those in-memory checks are not global. The
Durable Object adds a serialized deployment-wide maximum of **20 forwarding
attempts per UTC day** and at most **one attempt per reference every six hours**,
including across midnight. Failed or timed-out upstream requests still consume the daily budget, but the same reference can be attempted again after five minutes instead of waiting six hours. Successful sends keep the six-hour cooldown; there is no automatic retry storm. A stable key per reference deduplicates repeated firing
events in incident.io. The game does not automatically send a resolved event:
review and resolve alerts in incident.io. This is an operational alert budget,
not a limit on gameplay, Firestore, incoming Worker requests, or a guarantee of
provider-plan pricing. The daily budget can be exhausted by reports, so suppression
must be considered when interpreting an absence of alerts.

A Cloud roll HTTP 5xx entering automatic local fallback now reports its reference;
offline/network-only failures and normal cooldowns/restrictions do not create that
alert. The client does not send account IDs, saves, roll values, stacks or messages.
The alert endpoint does not send test events automatically. For an end-to-end
check, generate a controlled eligible application error after deployment and
inspect the endpoint response, Worker logs, alert-source event history and alert
routing. The event consumes budget and can trigger notifications.
