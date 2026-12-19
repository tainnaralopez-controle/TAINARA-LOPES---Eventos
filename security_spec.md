# Security Specification — Tainara Lopez Eventos

## 1. Data Invariants
1. **Review Publication Gate**: A review created by a public visitor MUST have `status == 'pending'`, `consentToPublish == true`, `rating` integer in `[1, 5]`, `clientName` length in `[2, 80]`, `comment` length in `[10, 800]`, optional bounded compressed JPEG/PNG/WebP data URLs `photo1Url`, `photo2Url`, `photo3Url` (each `<= 200,000` chars), and `createdAt == request.time`.
2. **No Unapproved Public Exposure**: Public `get` and `list` queries on `/reviews/{reviewId}` MUST only return documents where `resource.data.status == 'approved' && resource.data.consentToPublish == true`.
3. **Admin-Only Moderation & Curation**: Only verified administrators (`request.auth.token.email_verified == true` and either `request.auth.token.email == 'tainnaralopez@gmail.com'` or an existing `/admins/{uid}` document) can update/delete reviews, write `/socialPosts/{postId}`, write `/siteSettings/profile`, create/delete `/adminMedia/{mediaId}`, or manage `/admins/{adminId}`.
4. **No Shadow Fields or ID Poisoning**: All document IDs must satisfy `^[a-zA-Z0-9_\-]+$` with length `<= 128`, and all creates/updates strictly check `keys().hasOnly(...)` and `affectedKeys().hasOnly(...)`.

## 2. The "Dirty Dozen" Attack Payloads
1. **Self-Approval on Create**: `{ clientName: "Ana", company: "", rating: 5, comment: "Ótimo atendimento no evento.", eventReference: "", consentToPublish: true, status: "approved", createdAt: request.time, photo1Url: "", photo2Url: "", photo3Url: "" }` -> `PERMISSION_DENIED`
2. **Missing Consent on Create**: `{ ..., consentToPublish: false, status: "pending" }` -> `PERMISSION_DENIED`
3. **Shadow Field Injection on Review Create**: `{ ..., isAdmin: true }` -> `PERMISSION_DENIED`
4. **Client-Spoofed Timestamp on Create**: `{ ..., createdAt: "2020-01-01T00:00:00Z" }` -> `PERMISSION_DENIED`
5. **Rating Out of Bounds**: `{ ..., rating: 6 }` or `{ ..., rating: 0 }` or `{ ..., rating: 4.5 }` -> `PERMISSION_DENIED`
6. **Oversized Comment or Unbounded Review Photo**: `{ ..., comment: "A".repeat(2000) }` or `photo1Url: "data:text/html;base64,..."` -> `PERMISSION_DENIED`
7. **Unverified Admin Email Spoof**: Auth token with `{ email: "tainnaralopez@gmail.com", email_verified: false }` trying to read pending reviews -> `PERMISSION_DENIED`
8. **Public List of Pending Reviews**: Unauthenticated or non-admin query `where('status', '==', 'pending')` -> `PERMISSION_DENIED`
9. **Non-Admin Update to Review Status**: Non-admin user trying to `updateDoc` `status: 'approved'` -> `PERMISSION_DENIED`
10. **Non-Admin Create/Delete on Social Posts or Admin Media**: Anonymous or non-admin user trying to write `/socialPosts/post1` or `/adminMedia/med1` -> `PERMISSION_DENIED`
11. **ID Poisoning on Review Create**: Document ID with `/` or `1500` characters -> `PERMISSION_DENIED`
12. **Self-Promotion to Admin**: Non-admin authenticated user trying to write `/admins/{ownUid}` -> `PERMISSION_DENIED`
