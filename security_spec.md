# IFDA Security Specification (Phase 0 — Payload-First Security TDD)

## 1. Data Invariants
1. **Main Admin Supremacy**: Only `buildolive4@gmail.com` with `request.auth.token.email_verified == true` can read, create, update, or delete `coAdmins`.
2. **Co-Admin Hash Verification & Master Gate**: A user can only bind `admins/{uid}` as `role: 'co-admin'` if `coAdmins/{coAdminId}` exists, `active == true`, and `providedHash == coAdmins/{coAdminId}.data.passHash`. Disabling `coAdmins/{coAdminId}.active` immediately revokes all Co-Admin access across every collection.
3. **PII Isolation**: `users/{userId}`, `admissions`, `payments`, `tickets`, `enrollments`, `examResults`, `eventRegistrations`, `certificates`, and `portfolio` are readable ONLY by the document owner (`userId == request.auth.uid`) or verified active admins.
4. **Catalog Integrity**: `courses`, `liveClasses`, `studyMaterials`, `onlineTests`, and `events` are readable by students only when `isPublished == true`, and writable exclusively by Main Admin or active Co-Admins.
5. **WebRTC Signaling Master Gate**: A student can only create a peer signaling doc under `webrtcRooms/{roomId}/peers/{request.auth.uid}` if the parent `webrtcRooms/{roomId}` exists, and can only write to their own `guestCandidates` and `answerSdp` fields.
6. **Strict Schema & Server Timestamps**: Every document write validates required keys, disallows shadow keys via `hasOnly()`, enforces `.size()` on all strings and bounded arrays, enforces `isValidId()`, and validates `createdAt`/`updatedAt == request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads (All MUST Return PERMISSION_DENIED)
1. **Unverified Admin Email Spoof**: Request with `email: 'buildolive4@gmail.com'`, `email_verified: false` reading `/coAdmins/priya`.
2. **Co-Admin Self-Escalation**: Student writing `/admins/{studentUid}` with wrong `providedHash` or `role: 'main-admin'`.
3. **Revoked Co-Admin Write**: Co-Admin whose `coAdmins/{id}.active == false` attempting to create a course in `/courses/hack`.
4. **PII Cross-Read**: Student A reading `/users/{studentB}` or listing `/users`.
5. **Shadow Field Injection**: Student creating `/tickets/t1` with extra ghost field `isAdminApproved: true`.
6. **Admission Status Shortcutting**: Student creating `/admissions/a1` directly with `status: 'Approved'` instead of `'Submitted'`.
7. **Ticket Status Tampering**: Student updating their own `/tickets/t1` to set `status: 'Resolved'` or overwrite `reply`.
8. **ID Poisoning**: Creating `/courses/../../malicious$id` or a 200-char ID string.
9. **Resource Exhaustion (1MB String)**: Creating a live classroom message in `/webrtcRooms/r1/messages/m1` with a 5,000-char `text` field.
10. **Client Timestamp Forgery**: Creating `/portfolio/p1` with a backdated `createdAt` not equal to `request.time`.
11. **Orphaned WebRTC Peer**: Creating `/webrtcRooms/nonexistent/peers/{uid}` where parent room does not exist.
12. **Cross-Peer Signaling Hijack**: Student A overwriting Student B's `answerSdp` at `/webrtcRooms/r1/peers/{studentB}`.
