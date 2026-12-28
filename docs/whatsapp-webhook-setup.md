# WhatsApp Cloud API integration

## Supabase Edge Function secrets

Set these as Edge Function secrets in project `tcthrfpkydcmenxwajfg`; never commit values:

- `META_APP_SECRET`: Meta Developer App → App settings → Basic → App Secret.
- `WHATSAPP_WEBHOOK_VERIFY_TOKEN`: a random long secret chosen by you; use the same value in Meta Webhooks.
- `WHATSAPP_LINK_CODE_SECRET`: a separate random long secret used to hash one-time account-link codes.
- `WHATSAPP_ACCESS_TOKEN`: durable Meta system-user access token with `whatsapp_business_messaging`.
- `WHATSAPP_PHONE_NUMBER_ID`: the WhatsApp Cloud API phone-number ID.
- `WHATSAPP_GRAPH_API_VERSION`: current Graph API version supported by your Meta app (for example, a value in the format `vNN.N`).
- `WHATSAPP_DISPLAY_NUMBER`: optional business number shown in One's connect UI.
- `GEMINI_API_KEY`: existing One AI key (already used by `student-brain-ai`).

## Meta setup

Callback URL:

```
https://tcthrfpkydcmenxwajfg.supabase.co/functions/v1/whatsapp-webhook
```

In Meta Developer → WhatsApp → Configuration:

1. Set the callback URL and exact `WHATSAPP_WEBHOOK_VERIFY_TOKEN`.
2. Complete Verify and Save.
3. Subscribe the WhatsApp Business Account to the `messages` webhook field.
4. Subscribe the app to the WABA so events for the business number are delivered.

The Cloud API requires a Meta business portfolio, WhatsApp Business Account, a registered business phone number, and an access token with the messaging permission.

## One account linking

1. A signed-in user requests a one-time code by POSTing `{"action":"generate-link"}` to the Edge Function with their One access token.
2. The code expires after 10 minutes and is stored only as an HMAC hash.
3. The user sends `LINK 12345678` from their own WhatsApp number to the business number.
4. The webhook consumes the code once and links that WhatsApp number to the One user.
5. Further text messages are answered by Gemini using that user's saved One workspace data.

## Security and scope

- GET verification uses constant-time verify-token comparison; every Meta POST is checked against raw bytes using HMAC-SHA256 before JSON parsing.
- Link-code requests require a valid One session and are rate-limited. Codes are one-use, short-lived, and stored hashed.
- Inbound message IDs are deduplicated. Phone-to-user mapping is only created through the one-time code.
- Workspace data is loaded server-side for the linked user; message bodies and tokens are not logged.
- The WhatsApp AI bridge is read-only for now. It can answer from One data but must not claim to modify tasks, notes, expenses, or reminders.
- Replies are sent through the official WhatsApp Cloud API. Customer-initiated replies are used; outbound templates for business-initiated messaging are not implemented.
- Do not enable production messaging until the Meta app, business number, webhook subscription, and durable system-user token are configured and tested.
