## 1. Package Setup

- [x] 1.1 Install AWS SDK packages: `@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`, `@aws-sdk/client-ses`, `sharp`
- [x] 1.2 Uninstall old packages: `cloudinary`, `nodemailer`
- [x] 1.3 Update `.env` with AWS environment variables (`AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION`, `AWS_S3_BUCKET`, `CLOUDFRONT_DOMAIN`, `SES_FROM_EMAIL`) and remove old ones (`CLOUDINARY_*`, `SMTP_*`)

## 2. S3 Storage Library

- [x] 2.1 Create `src/lib/s3.js` with S3Client initialization, `uploadToS3(buffer, key, contentType)`, `deleteFromS3(key)`, `getSignedDownloadUrl(key, expiresInSeconds)`, and `getPublicUrl(key)` helper functions

## 3. SES Email Library

- [x] 3.1 Create `src/lib/ses.js` with SESClient initialization, `sendMail({ to, subject, html })` using `SendEmailCommand`, and `sendMailWithAttachment({ to, subject, html, attachments })` using `SendRawEmailCommand` with MIME construction
- [x] 3.2 Modify `src/lib/email.js` — replace Nodemailer import and transporter with `sendMail` import from `src/lib/ses.js`. Keep all HTML templates and exported functions unchanged
- [x] 3.3 Delete `src/lib/mailer.js` (replaced by `ses.js`)

## 4. Migrate Email API Routes

- [x] 4.1 Modify `src/app/api/email/test/route.js` — replace Nodemailer transporter with SES `sendMail`, update config check from `SMTP_USER`/`SMTP_PASS` to `AWS_REGION`/`SES_FROM_EMAIL`
- [x] 4.2 Modify `src/app/api/invoices/[id]/send/route.js` — replace `getTransporter`/`getFromAddress` from mailer.js with `sendMailWithAttachment` from ses.js for PDF attachment emails

## 5. Migrate Profile Picture Upload

- [x] 5.1 Modify `src/app/api/auth/profile-picture/route.js` — replace Cloudinary upload with `sharp` resize (300x300 WebP) + `uploadToS3` + `getPublicUrl` for CloudFront URL

## 6. Migrate Report Screenshot Upload

- [x] 6.1 Modify `src/app/api/reports/route.js` — replace Cloudinary upload with `uploadToS3` + `getPublicUrl`, store S3 key in `screenshotId` field

## 7. Migrate Task File Operations

- [x] 7.1 Modify `src/app/api/files/upload/route.js` — replace Cloudinary upload with `uploadToS3`, store S3 key in `cloudinaryId` field
- [x] 7.2 Modify `src/app/api/files/[taskId]/route.js` — replace `cloudinary.uploader.destroy()` with `deleteFromS3(key)`
- [x] 7.3 Modify `src/app/api/files/download/[id]/route.js` — replace Cloudinary URL redirect with `getSignedDownloadUrl` signed URL redirect

## 8. Cleanup

- [x] 8.1 Delete `src/lib/cloudinary.js` (replaced by `s3.js`)
- [x] 8.2 Verify build passes with `npm run build`

## 9. Verification

- [ ] 9.1 Test profile picture upload — verify image loads from CloudFront URL
- [ ] 9.2 Test task file upload, download (signed URL), and delete
- [ ] 9.3 Test report screenshot upload
- [ ] 9.4 Test send invoice email with PDF attachment
- [ ] 9.5 Test admin send test email
- [ ] 9.6 Test task assignment, status change, and deadline reminder emails
