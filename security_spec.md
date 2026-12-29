# Security Specification & Payload-First TDD

## 1. Data Invariants
1. A `UserProfile` document at `/users/{userId}` can only be created, read, or updated by its authenticated, email-verified owner (`request.auth.uid == userId`).
2. Newly registered users always start on `plan: "billion"`, `creditsRemaining: 1000000000`, and server-enforced `request.time` timestamps.
3. Credit deductions are strictly `20` credits per generation (`incoming().creditsRemaining == existing().creditsRemaining - 20` and `>= 0`).
4. Legacy accounts migrating from earlier monthly tiers can transition once from `existing().plan != "billion"` to `plan: "billion"` with `creditsRemaining: 1000000000`.
5. `Draft` documents at `/users/{userId}/drafts/{draftId}` require the parent `/users/{userId}` document to exist (`Master Gate`), must set `ownerId == request.auth.uid`, and cannot be listed or read by any other user.

## 2. Dirty Dozen Attack Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read of `/users/u1`.
2. Unverified email user (`email_verified: false`) creating `/users/u1`.
3. Cross-user read of `/users/u2` while signed in as `u1`.
4. Creating `/users/u1` with `creditsRemaining > 1000000000` or negative credits.
5. Creating `/users/u1` with a shadow field (`isAdmin: true`).
6. Creating `/users/u1` with a forged client-supplied `createdAt` timestamp != `request.time`.
7. Updating `/users/u1` to change immutable `uid` or `email`.
8. Incrementing `creditsRemaining` on `plan: "billion"` or deducting less than `20` credits per update.
9. Re-migrating an account that already has `plan: "billion"` back to `1000000000` credits.
10. Creating a draft in `/users/u2/drafts/d1` while authenticated as `u1`.
11. Injecting an oversized or invalid character document ID (`draftId = "../bad"` or >128 chars).
12. Listing `/users/u2/drafts` as `u1` or creating a draft with `content.size() > 30000`.
