# Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. Every document in `/judgeNotes/{noteId}`, `/simulationPresets/{presetId}`, and `/savedDiagrams/{diagramId}` belongs strictly to an authenticated, email-verified user identified by `ownerId == request.auth.uid`.
2. `ownerId` and `createdAt` are immutable once created (`incoming().ownerId == existing().ownerId && incoming().createdAt == existing().createdAt`).
3. `createdAt` on create and `updatedAt` on create/update must equal `request.time`.
4. All document IDs (`noteId`, `presetId`, `diagramId`) must match `^[a-zA-Z0-9_\-]+$` and stay `<= 128` characters.
5. Every string field is strictly bounded in `.size()`, numeric fields are bounded (`rating` 1..5, `ambientTempC` 15..55, `explodedAmount` 0..1), and enums (`rigType`, `faultInjection`) only allow known strings.
6. No unauthenticated reads, no cross-user `get` or `list` queries (`resource.data.ownerId == request.auth.uid` enforced in rules), and no extra "shadow" fields allowed (`keys().hasOnly(...)`).

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. Unauthenticated create on `/judgeNotes/note1` (`request.auth == null`).
2. Unverified email create (`request.auth.token.email_verified == false`).
3. Identity spoofing on create (`ownerId: "victim_uid"` while `request.auth.uid == "attacker_uid"`).
4. Shadow field injection on create (`extraAdminFlag: true` alongside valid fields).
5. Oversized document ID (`noteId` = 200 `'a'` chars) or invalid ID characters (`"../admin"`).
6. Oversized string DoS (`comment` > 1200 chars or `svgContent` > 200000 chars).
7. Out-of-bounds integer/number (`rating: 99` or `ambientTempC: 900`).
8. Invalid enum value (`faultInjection: "bypass_all"`).
9. Client-forged timestamp (`createdAt` != `request.time`).
10. Cross-user read or list (`allow list` query attempting to read another user's `ownerId`).
11. Immutable field mutation on update (`ownerId` or `createdAt` changed during update).
12. Unlisted key update (`affectedKeys()` includes `ownerId` or unknown field).
