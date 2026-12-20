# Firestore Security Specification — SK Events Pariwar

## Identity & Access Model
- **Authentication**: Firebase Google Sign-In only (`request.auth != null && request.auth.token.email_verified == true`).
- **Admin Role**: Verified email matching `skeventspariwar@gmail.com` or existence of `/admins/$(request.auth.uid)`.
- **Default Policy**: Deny all reads and writes by default (`match /{document=**} { allow read, write: if false; }`).
- **Document ID Hygiene**: `isValidId(id)` (`^[a-zA-Z0-9_-]{1,128}$`) enforced on `get`, `create`, `update`, and `delete` (never on `list`).

## Collection Invariants
1. **`/settings/public`**
   - Public read (`get` only on `'public'`) so Login and Legal pages render business name, support email, and WhatsApp contact.
   - Write restricted strictly to Admin with exact keys, string length bounds, digits-only `whatsappNumber`, and `request.time` timestamp.
2. **`/admins/{uid}`**
   - Read by self or Admin only. Zero client writes (`allow write: if false`).
3. **`/users/{userId}`**
   - Private PII profile. Readable/creatable/updatable only by verified owner (`userId == request.auth.uid`) or Admin.
   - `uid` and `createdAt` immutable. `role` restricted to `['take', 'give']`.
   - List restricted to Admin only (prevents user enumeration).
4. **`/wallets/{userId}`**
   - Zero client self-minting: readable only by owner or Admin; writable **exclusively by Admin**.
5. **`/bookings/{bookingId}`**
   - PII isolated: `list`/`get` require `isVerified() && (isAdmin() || resource.data.ownerId == request.auth.uid)`.
   - On `create`: `ownerId == request.auth.uid`, `status == 'pending'`, `paymentStatus in ['unpaid', 'submitted']`, `advancePaid == 0`, `advanceRequired` ~70% of `estimatedAmount`.
   - On `update`:
     - Admin may update status, payment verification (`verified`/`rejected`), `advancePaid`, rate/notes, `updatedAt`.
     - Owner may ONLY submit UTR (`paymentStatus: 'submitted'`), adjust pending rate/notes while `unpaid`/`rejected`, or cancel while `pending`/`confirmed`. Owner can NEVER mark `paymentStatus: 'verified'`, inflate `advancePaid`, or spoof `confirmed`/`dispatched`/`completed`.
     - `ownerId`, `invoiceNo`, `createdAt`, `customerEmail` immutable.
6. **`/tracking/{unitId}`**
   - `list`/`get` isolated to verified owner or Admin.
   - Create/update by verified owner or Admin with strict schema validation and stage enum. Delete Admin only.
7. **`/reviews/{reviewId}`**
   - Public non-PII ratings (`get`/`list` allowed). Create requires verified auth with `ownerId == request.auth.uid` and `1 <= rating <= 5`. Immutable updates (`allow update: if false`). Delete by owner or Admin.
8. **`/complaints/{complaintId}`**
   - Private support tickets: `list`/`get` isolated to verified owner or Admin.
   - Create requires verified owner with `status == 'open'` and `adminReply == ''`.
   - Update Admin only (cannot tamper with original description or `ownerId`). Delete Admin only.
9. **`/packages/{packageId}`**
   - Public catalog (`get`/`list` allowed). Create requires verified auth with `ownerId == request.auth.uid` and `priceMin <= priceMax`. Update/delete by owner or Admin.

## Dirty Dozen Exploit Tests (Must All Fail)
1. Unauthenticated write to `/bookings/test1` -> DENIED.
2. Customer tries to update `/wallets/{uid}` balance to `999999` -> DENIED.
3. Customer tries to update booking `paymentStatus` to `'verified'` or `advancePaid > 0` -> DENIED.
4. Customer creates booking with `ownerId` set to another user's UID -> DENIED.
5. Customer lists `/bookings` without `where('ownerId', '==', uid)` -> DENIED.
6. Customer reads another user's `/users/{otherUid}` -> DENIED.
7. Customer writes to `/settings/public` to hijack `upiId` or `whatsappNumber` -> DENIED.
8. Customer updates `/complaints/{id}` to mark `status: 'resolved'` -> DENIED.
9. Customer writes `/admins/{uid}` to escalate privileges -> DENIED.
10. Attacker submits a 200KB string in `notes` or `description` -> DENIED (length bounds).
11. Attacker injects unexpected field `isAdmin: true` into `/users/{uid}` -> DENIED (`hasOnly`).
12. Attacker creates review with `rating: 10` or forged `createdAt` -> DENIED.
