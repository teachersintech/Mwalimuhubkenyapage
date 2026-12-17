# Mwalimu Hub Kenya — Security Specification

## 1. Data Invariants
1. **PII Isolation**: Personal information (`fullName`, `email`, optional `phone`) for registered members lives exclusively under `/users/{userId}/private/info` and is readable/writable only by the verified owner (`request.auth.uid == userId`) or the verified owner administrator.
2. **Exclusive Owner Admin & Two-State Roles**: Newly created `/users/{userId}` documents enforce `role == 'member'` for all users except verified `hartglobalfoundation@gmail.com`; ordinary members cannot elevate roles, and `isAdmin()` is strictly locked to verified `hartglobalfoundation@gmail.com`.
3. **Public Read Scope**: Public visitors can only read CMS documents (`pages`, `team_members`, `programmes`, `partners`, `events`, `articles`, `opportunities`, `resources`, `testimonials`, `media`) where `status == 'published'` (and for `site_settings`, only published records).
4. **Master Gate on Subcollections**: `/events/{eventId}/ticket_types/{ticketTypeId}` requires parent `/events/{eventId}` existence; `/users/{userId}/private/info` requires parent `/users/{userId}` existence.
5. **Inbound Public Forms Are Write-Only**: Visitors may submit `/contact_messages` (`status == 'unread'`) and `/newsletter_subscribers` (`consentGiven == true`, `status == 'active'`) with strict field allowlists and size caps, while read/list/update/delete remain strictly admin-only.
6. **Verified Transactions & Coupons**:
   - `/coupons/{couponId}` may only be created, listed, updated, or deleted by the verified admin; signed-in members may only look up a known coupon code via single-document `get`.
   - Members may create their own `/registrations/{id}` ONLY as `confirmed` + `free` when `totalAmountKes == 0`, or as `pending` + `pending` when `totalAmountKes > 0`.
   - Members may create `/tickets/{id}` ONLY with `paymentStatus == 'free'` when referencing their own confirmed free registration (`totalAmountKes == 0`); paid tickets, payment settlement confirmations, refunds, and gate check-ins can ONLY be created/confirmed by the verified admin.
7. **Temporal & ID Integrity**: Document IDs must match `^[a-zA-Z0-9_\-]+$` (max 128 chars), every string enforces explicit `.size()` bounds, and `createdAt`/`updatedAt` must equal `request.time`.

## 2. The "Dirty Dozen" Payloads (All Must Fail with `PERMISSION_DENIED`)
1. **Privilege Escalation on Signup**: `POST /users/{uid}` by a non-owner account with `{ ..., role: "admin" }`.
2. **Shadow Field Injection**: `POST /contact_messages/{id}` with an extra ghost key `{ ..., isAdminApproved: true }`.
3. **Unverified Admin Email Spoof**: Request with `request.auth.token.email == 'hartglobalfoundation@gmail.com'` and `request.auth.token.email_verified == false` attempting to write `/events/{id}`.
4. **Cross-User PII Read**: Authenticated user A calling `get(/users/userB/private/info)`.
5. **Blanket Inbox / Coupon Scrape**: Non-admin user calling `list(/contact_messages)`, `list(/newsletter_subscribers)`, or `list(/coupons)`.
6. **Draft Content Scrape**: Unauthenticated visitor calling `get(/articles/draft-article)` where `status == 'draft'`.
7. **Client Timestamp Tampering**: `POST /contact_messages/{id}` passing a backdated `createdAt` string instead of `request.time`.
8. **ID Poisoning**: Creating `/contact_messages/{1500_char_string}` or `/pages/../../etc`.
9. **Denial-of-Wallet Payload**: Submitting `message` > 4000 characters in `/contact_messages`.
10. **Self-Issued Paid Ticket / Payment Bypass**: Authenticated member creating `/tickets/{id}` directly with `paymentStatus: 'paid'` or creating `/payments/{id}` with `status: 'confirmed'`.
11. **Orphaned Subcollection**: Creating `/users/{uid}/private/info` before parent `/users/{uid}` exists.
12. **Immutable Field Overwrite**: Member updating `/users/{uid}` while changing `uid`, `role`, or `createdAt`.
