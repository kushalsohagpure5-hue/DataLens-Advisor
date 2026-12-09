# Security Specification — DataLens Advisor Firestore Rules

## 1. Data Invariants
1. Every `AnalysisRecord` document lives strictly at `/users/{userId}/analyses/{analysisId}` and belongs solely to the verified Firebase Auth user whose `uid` equals `{userId}` and `data.ownerId`.
2. No unauthenticated user may read, list, create, update, or delete any document.
3. All write operations (`create`, `update`, `delete`) require `request.auth.token.email_verified == true`.
4. `id`, `ownerId`, and `createdAt` are immutable after creation; `createdAt` (on create) and `updatedAt` (on create and update) must strictly equal `request.time`.
5. No shadow/arbitrary keys are allowed (`hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` action branches on update).
6. Document IDs (`userId`, `analysisId`) must match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters.
7. All strings and nested arrays (`profile.columns <= 150`, `profile.sampleRows <= 10`, `report.objectives <= 10`) have strict upper bounds to prevent Denial-of-Wallet resource exhaustion.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read/list on `/users/uid1/analyses`.
2. Authenticated user `uid2` attempting `get` on `/users/uid1/analyses/a1`.
3. Authenticated user `uid2` attempting `list` on `/users/uid1/analyses`.
4. Authenticated user `uid1` with `email_verified: false` attempting `create`.
5. Authenticated user `uid1` creating a doc with `ownerId: "uid2"` (Identity Spoofing).
6. Authenticated user `uid1` creating a doc with `id: "mismatch"` at `/users/uid1/analyses/a1`.
7. Authenticated user `uid1` creating a doc with an extra shadow field `isAdmin: true`.
8. Authenticated user `uid1` creating a doc with a 1.5KB `analysisId` path parameter (ID Poisoning).
9. Authenticated user `uid1` creating a doc with client-forged `createdAt` != `request.time`.
10. Authenticated user `uid1` updating immutable `ownerId` or `createdAt`.
11. Authenticated user `uid1` updating `title` to an empty string or >180 characters (Value Poisoning).
12. Authenticated user `uid1` reading/writing any unmapped collection path such as `/test/connection` or `/admin/secrets`.
