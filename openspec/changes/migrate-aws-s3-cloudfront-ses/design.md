## Context

The Bizotic CRM app currently uses Cloudinary for all file storage (profile pictures, report screenshots, task files) and Nodemailer with Gmail SMTP for transactional emails. The app is deployed on Vercel with a Neon PostgreSQL database.

Current file flow: Browser → API route → Cloudinary SDK → Cloudinary CDN
Current email flow: API route → Nodemailer → Gmail SMTP

Target file flow: Browser → API route → AWS S3 → CloudFront CDN (public) / Signed URLs (private)
Target email flow: API route → AWS SES SDK

## Goals / Non-Goals

**Goals:**
- Replace Cloudinary with S3 + CloudFront for file storage and delivery
- Replace Nodemailer/Gmail with SES for all transactional emails
- Enable private file access via time-limited signed URLs for task files
- Enable custom domain email sending (`noreply@bizotictech.com`)
- Use `sharp` for server-side image resizing (profile picture thumbnails)

**Non-Goals:**
- No database schema changes (reuse `cloudinaryUrl`/`cloudinaryId` fields)
- No client-side direct uploads (keep server-side API route uploads)
- No email template redesign
- No migration script for existing Cloudinary files

## Decisions

### 1. Public vs Private file access strategy
**Decision**: Profile pictures and report screenshots served via CloudFront (public CDN). Task files served via S3 signed URLs (private, 1-hour expiry).

**Why**: Profile pictures are displayed across the app (sidebar, headers, team pages) and need fast, cacheable delivery. Task files contain business-sensitive data and should only be accessible to authorized users with time-limited links.

**Alternative considered**: Serve all files via signed URLs. Rejected because profile pictures would require constant URL regeneration and break browser caching.

### 2. Image resizing approach
**Decision**: Use `sharp` in the API route to resize profile pictures to 300x300 WebP before uploading to S3.

**Why**: Cloudinary handled this via eager transforms. `sharp` is lightweight, runs in Node.js, and is natively supported on Vercel serverless functions.

**Alternative considered**: Use S3 Lambda@Edge for on-the-fly resizing. Rejected — adds complexity, cost, and latency for a simple 300x300 crop.

### 3. SES email with attachments (invoice PDFs)
**Decision**: Use `SendRawEmailCommand` with manually constructed MIME for emails with PDF attachments. Use `SendEmailCommand` for plain HTML emails.

**Why**: `SendEmailCommand` doesn't support attachments. `SendRawEmailCommand` requires raw MIME but handles all use cases. Build a small MIME helper function rather than adding a dependency.

**Alternative considered**: Keep `nodemailer` just for MIME composition + send via SES SMTP endpoint. Rejected — defeats the purpose of removing nodemailer and adds unnecessary SMTP overhead.

### 4. S3 key structure
**Decision**: Use predictable path-based keys:
- `profile-pictures/user_{userId}_{timestamp}.webp`
- `reports/{userId}/report_{timestamp}.webp`
- `tasks/{taskId}/{timestamp}_{sanitizedFilename}`

**Why**: Matches the existing Cloudinary folder structure (`bizotic/profile-pictures`, `bizotic/reports/{userId}`, `bizotic/tasks/{taskId}`). Easy to browse in S3 console and set granular IAM policies per prefix.

### 5. Reuse existing database fields
**Decision**: Store S3 keys in existing `cloudinaryUrl` and `cloudinaryId` fields rather than renaming them.

**Why**: Avoids a database migration. Field names are implementation details not exposed to users. Can rename later as a separate cleanup task.

## Risks / Trade-offs

- **[SES sandbox mode]** → New SES accounts can only send to verified emails. Must request production access before go-live. Mitigation: Request production access immediately during AWS setup phase.

- **[Sharp on Vercel]** → `sharp` requires native binaries. Mitigation: Vercel supports `sharp` natively in serverless functions — just ensure it's in `dependencies` not `devDependencies`.

- **[Signed URL expiry]** → Task file download links expire after 1 hour. If a user keeps a tab open longer, the link breaks. Mitigation: Generate fresh signed URLs on each download request (current download endpoint already does a redirect per request).

- **[No file migration]** → Existing Cloudinary URLs in the database will break if Cloudinary account is deleted. Mitigation: Keep Cloudinary account active (free tier) until all old files are naturally replaced, or run a manual migration later.

## Migration Plan

1. Complete AWS Console setup (IAM, S3, CloudFront, SES) — prerequisites
2. Install new packages, create `s3.js` and `ses.js` helper libraries
3. Migrate email sending first (lower risk, independently testable)
4. Migrate file uploads one route at a time (profile-picture → reports → task files)
5. Migrate file download and delete
6. Remove old packages and delete old files
7. Update Vercel environment variables
8. Deploy and verify all flows end-to-end

**Rollback**: Revert the commit and restore old env vars. Old Cloudinary/Gmail config still works independently.
