## Why

The app currently uses Cloudinary for file uploads/CDN and Gmail SMTP via Nodemailer for transactional emails. Cloudinary's free tier has limited bandwidth (25GB), public-only URLs (no private file access control), and expensive scaling. Gmail SMTP limits sending to 500 emails/day, overwrites custom `From` addresses, and is unsuitable for a business app. Migrating to AWS S3 + CloudFront + SES gives us private file access via signed URLs, custom domain email (`noreply@bizotictech.com`), and production-grade scalability at ~$2/month.

## What Changes

- **BREAKING**: Replace Cloudinary SDK with AWS S3 SDK for all file uploads (profile pictures, report screenshots, task files)
- **BREAKING**: Replace Nodemailer/Gmail SMTP with AWS SES for all email sending (task notifications, invoice PDFs, deadline reminders, test emails)
- Add CloudFront CDN for serving public files (profile pictures, report screenshots)
- Add S3 signed URLs for private file downloads (task files with time-limited access)
- Add `sharp` for server-side image resizing (replaces Cloudinary's eager transformations for profile pictures)
- Remove `cloudinary` and `nodemailer` npm packages
- Replace environment variables: `CLOUDINARY_*` and `SMTP_*` → `AWS_*`, `CLOUDFRONT_DOMAIN`, `SES_FROM_EMAIL`

## Non-goals

- No changes to the database schema (reuse existing `cloudinaryUrl`/`cloudinaryId` fields for S3 keys)
- No migration of existing files from Cloudinary to S3 (new uploads go to S3, old URLs remain functional)
- No client-side upload changes (all uploads remain server-side via API routes)
- No changes to email HTML templates — only the transport layer changes

## Capabilities

### New Capabilities
- `aws-s3-storage`: S3 client setup, file upload/delete/signed-URL helpers, CloudFront public URL generation
- `aws-ses-email`: SES client setup, send email (plain HTML and with attachments), replacing Nodemailer transport

### Modified Capabilities
<!-- No existing spec-level requirement changes — this is a transport/infrastructure swap -->

## Impact

- **Dependencies**: Remove `cloudinary`, `nodemailer`. Add `@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`, `@aws-sdk/client-ses`, `sharp`
- **Files replaced**: `src/lib/cloudinary.js` → `src/lib/s3.js`, `src/lib/mailer.js` → `src/lib/ses.js`
- **API routes modified**: `auth/profile-picture`, `reports`, `files/upload`, `files/[taskId]`, `files/download/[id]`, `invoices/[id]/send`, `email/test`
- **Email lib**: `src/lib/email.js` — transport swap only, templates unchanged
- **Environment**: New AWS credentials required on Vercel deployment
