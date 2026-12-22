# Chaos Tests, Security, and Launch Traps

For web and mobile apps with login, payments, user data, or a public launch.
Does not apply to local tools, CLIs, or internal scripts.

**Pick rows, do not run everything.** Take the rows the diff or launch actually
touches. Write `NOT RUN — <reason>` on relevant rows you could not test.

**Run it safely:** these tests create data and errors. Run them locally or in
staging, with a test account and the payment provider's test mode. Never against
production, real users, or systems the owner does not control. If a test needs to
write somewhere you may not write, mark the row `WAITING ON USER`.

---

## 1. Chaos tests: what real users do

| # | Try this | Green when |
|---|---|---|
| 1 | Double-tap pay/submit | Exactly one order. The server stops the duplicate (idempotency key), not just a greyed-out button |
| 2 | A 40+ character name with accents, a hyphen, and emoji | Saved in full without breaking the layout |
| 3 | A huge file (several GB) | Rejected before upload with a clear limit. The server enforces it too |
| 4 | Phone number with spaces, dashes, and a country code (`+44`) | Accepted and stored in one format |
| 5 | Same account in two tabs, edit in both | No silent overwrite or double action |
| 6 | Delete the account, sign up again with the same email | Works, and old data does not come back |
| 7 | Negative age, 0, and absurdly large numbers | Rejected on the server with an explanation |
| 8 | Birth date in the future | Rejected on the server with an explanation |
| 9 | Open a shared link while logged out | Login or "no access", then back to the link. Never `null` or someone else's data |
| 10 | Corrupt image, or a format the app cannot read (e.g. HEIC) | Converted or clearly rejected. Never an image that just disappears |
| 11 | Address with apartment, floor, or c/o | There is room for it, and it survives all the way through |
| 12 | Tap before the page has finished loading, on a slow network | The tap works or the button is visibly inactive. Never a lost or doubled action |

---

## 2. Security

**Always check when the app holds user data:**

- [ ] **Other people's data:** log in as user A and request an ID that belongs
      to B, directly against the API. Must return 403/404.
- [ ] **The database from outside:** with Supabase and similar, the public key
      ships in browser code. Query every table with it, without logging in:
```bash
curl -s "$URL/rest/v1/<table>?select=*&limit=1" -H "apikey: $PUBLIC_KEY"
```
      Rows in the response = open database. `[]` only proves something if the
      table has rows. Test writes too, in staging.
- [ ] **Views bypass row-level security (RLS)** in Postgres unless created with
      `security_invoker = true` (Postgres 15+).
- [ ] **Secrets:** no service keys in client code, the built bundle, or git
      history.

**Check a row when the app has what the left column says:**

| Does the app have … | Hole | Green when |
|---|---|---|
| Login with Google/Microsoft etc. | Email used as identity (nOAuth) | Accounts link on the provider's stable user ID, not email |
| SAML | Forged login | Maintained library, signature required on the exact assertion that is read |
| JWT | Algorithm swap (`none`, RS256 -> HS256) | Allowed algorithm is pinned in code |
| One-time codes (2FA) | Reuse and guessing | Each code works once, and attempts are limited per account |
| GraphQL | Many attempts in one request via aliases | The limit counts operations, not HTTP calls |
| Passwords with bcrypt | Truncates after 72 bytes (long usernames have cancelled out the password) | Only the password is hashed, and its length is capped |
| Tokens and reset links | `Math.random()` is predictable | Cryptographically random (`crypto.randomUUID()` / `randomBytes`) |
| Secrets compared in code | Guessing via response time | Constant-time comparison (`timingSafeEqual`) |
| Custom encrypted cookies | Padding oracle | Authenticated encryption (AES-GCM) or the framework's own solution |
| Unique usernames | Unicode lookalikes | Normalized before uniqueness check and lookup, the same way everywhere |
| Regex on user input | One string freezes the server (ReDoS) | Length limit and no nested repetition |
| Merging JSON from users | Prototype pollution | Schema validation that rejects `__proto__` and `constructor` |
| Server-side templates | User text runs as a template | User text is only ever data, never the template itself |
| XML, SVG, or Office files coming in | Reads files on the server (XXE) | External entities are disabled |
| WebSocket | A foreign site connects with the user's cookie | `Origin` is checked, and connecting requires a token |
| Per-IP limits | Forged `X-Forwarded-For` | The header is trusted only from your own proxy |
| Shared cache or CDN | Poisoned response, or a private one served to others | Private responses are `no-store`, and headers that change the response are in the cache key |
| Your own server or proxy | HTTP/2 Rapid Reset, request smuggling | Patched version, or a platform that handles it |

---

## 3. Launch traps (even with 0 users)

- [ ] **Hard cost cap:** bandwidth, functions, database, AI calls, and SMS. An
      alert stops nothing. If the provider has no cap, put your own switch or
      limit in front.
- [ ] **Function that triggers itself** (write -> function -> write): has a stop
      condition and is tested with one real event.
- [ ] **Keyboard and images:** the whole main journey works with `Tab` and
      `Enter`, focus is visible, and meaningful images have alt text.
- [ ] **Rollback:** the previous version can be restored, and someone has tried.

**Legal: raise it, do not rule on it.** Report missing items to the user with a
source for the countries the app launches in. This is not legal advice.

- [ ] **Email and SMS:** consent before marketing, a clear sender, and easy
      opt-out.
- [ ] **Fonts and third parties:** fonts are self-hosted, and tracking starts
      only after consent.
- [ ] **Session recording and analytics:** fields the user types in are masked.
- [ ] **Age:** sign-up handles children according to the applicable age limit.
- [ ] **User uploads:** there is a way to report and remove stolen content (in
      the US, also a registered DMCA agent).
- [ ] **Subscriptions:** price, renewal, and cancellation are stated right next
      to the buy button.

---

## 4. How this affects the verdict

- **`STOP`:** a confirmed hole that exposes someone else's data or account,
  charges money incorrectly, or leaves cost uncapped at public launch.
- **`APPROVED WITH NOTES`:** relevant rows that are `NOT RUN` or `WAITING ON
  USER`, and legal items that need an answer.
- **Can wait:** everything else. Do not inflate a small app with rows it does
  not have.
- A hole only counts when shown with a request or a line of code.
