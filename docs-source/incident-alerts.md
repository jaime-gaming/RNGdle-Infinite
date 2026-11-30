# incident.io alert source and quota protection

The HTTP alert source requires both its URL and its bearer token. Store them as
separate Cloudflare Worker secrets, never in a Vite variable, Git, browser code,
logs, or chat:

```sh
npx wrangler secret put INCIDENT_IO_ALERT_EVENTS_URL
npx wrangler secret put INCIDENT_IO_ALERT_EVENTS_TOKEN
```

Use the URL and token from the incident.io HTTP alert source. The URL must be
`https://api.incident.io/v2/alert_events/http/<source-id>`. The Worker sends the
source token in `Authorization: Bearer ...`. The source configuration and an
incident.io alert route must be enabled and tested on the provider side; an HTTP
success means the event was accepted, not that a notification or incident was
necessarily created. See https://docs.incident.io/integrations/declare-incidents-automatically.

Deploy the Worker with the `INCIDENT_RATE_LIMIT` binding and `v2` SQLite Durable
Object migration in `wrangler.jsonc`. It fails closed when the limiter or either
secret is missing: it does not forward unbounded traffic. The endpoint returns
`not-configured`, `throttled`, or `budget-unavailable-or-exhausted` for a
suppressed report. A provider rejection is HTTP 502 and logs its HTTP status,
without the URL, token, or response body. A network failure also logs a sanitized
message. Use the browser Network panel to inspect `/api/client-errors`; do not
share the authorization headers or any secret.

The browser sends only allowlisted references, only in production, and suppresses
the same code for five minutes per tab. Worker isolates have a per-IP minute
limit and a per-IP/code cooldown, but those in-memory checks are not global. The
Durable Object adds a serialized deployment-wide maximum of **20 forwarding
attempts per UTC day** and at most **one attempt per reference every six hours**,
including across midnight. Failed or timed-out upstream requests consume budget;
there is no retry storm. A stable key per reference deduplicates repeated firing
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
