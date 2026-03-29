# Bizotic WebApp — Technology Stack Migration Report

**Date:** 29 March 2026
**Prepared by:** Development Team
**Project:** Bizotic CRM/ERP WebApp

---

## 1. Executive Summary

We have upgraded the Bizotic WebApp infrastructure from basic/free-tier services to production-grade AWS cloud services. This migration improves security, scalability, email deliverability, and reduces long-term costs while preparing the platform for business growth.

---

## 2. What Changed

| Component | Previous Stack | New Stack |
|-----------|---------------|-----------|
| **Database** | SQLite (local file) | Neon Serverless PostgreSQL (cloud) |
| **File Storage & CDN** | Cloudinary | AWS S3 + AWS CloudFront |
| **File Access Control** | Public URLs (no access control) | Signed URLs (time-limited, private) |
| **Email Service** | Gmail SMTP via Nodemailer | AWS SES (Simple Email Service) |
| **Image Processing** | Cloudinary transforms | Sharp (server-side) |

**Unchanged:** Next.js 16, React 19, Tailwind CSS 4, Prisma ORM, JWT Authentication, Vercel Hosting

---

## 3. Why Each Change Was Made

### 3.1 Database: SQLite to Neon PostgreSQL

| Concern | SQLite (Before) | Neon PostgreSQL (After) |
|---------|----------------|------------------------|
| **Deployment** | Cannot deploy on serverless platforms (Vercel) | Cloud-hosted, works everywhere |
| **Concurrent Users** | Single-user file lock, breaks with multiple users | Handles thousands of concurrent connections |
| **Data Safety** | Local file — lost if server resets | Cloud-hosted with automatic backups |
| **Scalability** | Not suitable for production | Auto-scaling, production-ready |

**Business Impact:** Without this change, the app simply could not be deployed for real users. SQLite is a development-only database.

---

### 3.2 File Storage: Cloudinary to AWS S3 + CloudFront

| Concern | Cloudinary (Before) | AWS S3 + CloudFront (After) |
|---------|--------------------|-----------------------------|
| **Cost** | Free: 25GB bandwidth, then $0.40/GB. Paid plan: $89/month | S3: $0.023/GB storage. CloudFront: first 1TB free |
| **File Size Limit** | 10MB (free), 100MB (paid) | 5TB per file |
| **Security** | All file URLs are public and permanent | Task files use signed URLs — expire after 1 hour, private by default |
| **Custom Domain** | Paid plan only | Free with CloudFront |
| **Vendor Lock-in** | Proprietary API | S3 is industry standard — compatible with 100+ tools |
| **Control** | Cloudinary decides caching, edge locations | Full control over CDN behavior, caching rules |

**Business Impact:**
- **Security:** Client task files (contracts, designs, deliverables) are now private. Previously, anyone with the URL could access them permanently. Now they require authentication and links expire.
- **Cost Savings:** At scale, Cloudinary would cost $89+/month. AWS will cost under $2/month for our usage.

---

### 3.3 Email: Gmail SMTP to AWS SES

| Concern | Gmail SMTP (Before) | AWS SES (After) |
|---------|--------------------|--------------------|
| **Daily Limit** | 500 emails/day (free Gmail) | 50,000 emails/day |
| **Sender Address** | Must use personal Gmail address — Gmail overwrites custom "From" | Send from `noreply@bizotictech.com` — your own domain |
| **Client Perception** | Invoice emails show "sent from gmail.com" | Invoice emails show "sent from bizotictech.com" |
| **Deliverability** | Shared Gmail reputation — emails may land in spam | Dedicated domain reputation with DKIM/SPF authentication |
| **Reliability** | Google can revoke app passwords anytime | IAM credentials — we control access |
| **Cost** | Free but limited | $0.10 per 1,000 emails (~$1/month) |
| **Attachments** | Works but unreliable at scale | Built for transactional emails with attachments (invoice PDFs) |

**Business Impact:**
- **Professionalism:** Clients receiving invoices will see emails from `BizoticTechnologies <noreply@bizotictech.com>` instead of a personal Gmail address.
- **Reliability:** No more worrying about Gmail blocking our emails or hitting daily limits as the team grows.
- **Deliverability:** Proper DKIM/SPF authentication means our emails are less likely to land in spam.

---

## 4. Cost Comparison

### Monthly Cost Estimate (for 10–50 users)

| Service | Before | After |
|---------|--------|-------|
| Database | $0 (SQLite — but can't deploy) | $0 (Neon free tier) |
| File Storage + CDN | $0 free tier / $89 paid | ~$1 (S3 + CloudFront) |
| Email | $0 (Gmail — 500/day limit) | ~$0.50 (SES) |
| Hosting (Vercel) | $0 (free tier) | $0 (free tier) |
| **Total** | **$0–$89/month** | **~$1.50/month** |

### At Scale (100+ users, high usage)

| Service | Cloudinary + Gmail | AWS Stack |
|---------|-------------------|-----------|
| Estimated Cost | $89–$249/month | $5–$15/month |

---

## 5. Security Improvements

| Area | Before | After |
|------|--------|-------|
| **Task Files** | Public URLs — anyone with the link can access forever | Signed URLs — expire after 1 hour, require authentication |
| **Email Credentials** | Gmail app password — can be revoked by Google | AWS IAM credentials — we control lifecycle |
| **Email Authentication** | No DKIM/SPF — emails may be flagged as spam | Full DKIM/SPF — authenticated domain sending |
| **Database** | Local file — no encryption, no access control | Cloud PostgreSQL with SSL, IAM access |

---

## 6. What This Enables Going Forward

1. **Production Deployment:** The app can now be deployed on Vercel for real users
2. **Team Scaling:** Email limits won't block operations as the team grows
3. **Client Trust:** Professional email branding with company domain
4. **Data Security:** Sensitive files are protected with time-limited access
5. **Cost Efficiency:** Infrastructure scales affordably — pay only for what you use
6. **Future Flexibility:** AWS services integrate with each other — easy to add Lambda, CloudWatch monitoring, backups, etc.

---

## 7. Migration Status

| Phase | Status |
|-------|--------|
| Database migration (SQLite to PostgreSQL) | Completed |
| File storage migration (Cloudinary to S3 + CloudFront) | Code complete — awaiting AWS setup |
| Email migration (Gmail SMTP to SES) | Code complete — awaiting AWS setup |
| AWS account setup (IAM, S3, CloudFront, SES) | Pending |
| Vercel deployment | Ready after AWS setup |

---

## 8. Action Items Required

1. **AWS Account Setup** — Create IAM user, S3 bucket, CloudFront distribution, and SES identity
2. **Domain Verification** — Add DNS records for SES email authentication (DKIM)
3. **SES Production Access** — Request removal from SES sandbox (24-hour approval)
4. **Vercel Deployment** — Add environment variables and deploy
5. **Testing** — Verify all file uploads, downloads, and email flows

**Estimated time to go live:** 2–3 days (mostly waiting for SES approval)

---

*This report covers the technical infrastructure changes made to the Bizotic WebApp platform to prepare it for production deployment and business use.*
