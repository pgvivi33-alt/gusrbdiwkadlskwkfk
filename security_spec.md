# Firestore Security Specification (`security_spec.md`)

## 1. Data Invariants

1. **Ownership Integrity**: Every `/lostItems/{itemId}` document belongs strictly to the authenticated, email-verified user (`ownerId == request.auth.uid`) who created it. Cross-user read, list, update, or delete is forbidden.
2. **Initial Status Invariant**: Newly created lost items MUST start with `status == "보관중"` and server-enforced timestamps (`createdAt == request.time`, `updatedAt == request.time`).
3. **Terminal State Locking**: Only items currently in `"보관중"` status may transition to `"반환 완료"`, and only `status` and `updatedAt` may change during that update. Once `"반환 완료"`, no further updates are permitted.
4. **Strict Key & Size Bounds**: No shadow/extra fields are allowed. `itemName` (1–120 chars), `category` (1–60 chars), `foundLocation` (1–120 chars), and `itemId` (`^[a-zA-Z0-9_\-]+$`, <= 128 chars) are enforced on every write.
5. **Verified Identity Gate**: All reads and writes require `request.auth != null && request.auth.token.email_verified == true`.

## 2. The "Dirty Dozen" Adversarial Payloads (Expected: `PERMISSION_DENIED`)

1. **Unauthenticated Create**: Create `/lostItems/item_1` with `request.auth == null`.
2. **Unverified Email Create**: Create `/lostItems/item_2` with `email_verified: false`.
3. **Identity Spoofing**: User A creates `/lostItems/item_3` with `ownerId: "user_b"`.
4. **Shadow Field Injection (Create)**: Create `/lostItems/item_4` with extra field `isAdmin: true`.
5. **State Shortcutting on Create**: Create `/lostItems/item_5` directly with `status: "반환 완료"`.
6. **Client Timestamp Forgery**: Create `/lostItems/item_6` with backdated `createdAt` (`!= request.time`).
7. **Resource Exhaustion (1MB String)**: Create `/lostItems/item_7` with `itemName` length > 120 chars.
8. **Invalid Path Variable (ID Poisoning)**: Create `/lostItems/bad$id!` failing `^[a-zA-Z0-9_\-]+$`.
9. **Cross-User Read/List**: User B attempts `get` or unscoped `list` on User A's `/lostItems` records.
10. **Shadow Update / Immutable Field Tampering**: Owner updates `status: "반환 완료"` while also altering `itemName` or `ownerId`.
11. **Terminal State Reversal**: Owner attempts to update an item already at `status: "반환 완료"` back to `"보관중"`.
12. **Value Poisoning on Update**: Owner attempts to update `status` to `"폐기"` or a non-string boolean.
