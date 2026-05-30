import { sendMail } from '@/lib/ses'

const appUrl = process.env.APP_URL || 'http://localhost:3000'

// Escape user-provided text so it can't inject HTML/script tags into emails.
function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function emailLayout(title, body) {
  return `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto;">
      <div style="background: #18181b; padding: 20px 24px; border-radius: 12px 12px 0 0;">
        <h1 style="color: #fff; font-size: 18px; margin: 0;">Bizotic</h1>
      </div>
      <div style="border: 1px solid #e4e4e7; border-top: none; padding: 24px; border-radius: 0 0 12px 12px;">
        <h2 style="color: #18181b; font-size: 16px; margin: 0 0 16px;">${title}</h2>
        ${body}
        <hr style="border: none; border-top: 1px solid #e4e4e7; margin: 24px 0;" />
        <p style="color: #a1a1aa; font-size: 12px; margin: 0;">
          This is an automated notification from Bizotic. Do not reply to this email.
        </p>
      </div>
    </div>
  `
}

function infoRow(label, value) {
  return `
    <tr>
      <td style="padding: 6px 12px 6px 0; color: #71717a; font-size: 14px; white-space: nowrap;">${label}</td>
      <td style="padding: 6px 0; color: #18181b; font-size: 14px; font-weight: 500;">${value}</td>
    </tr>
  `
}

function taskTable(task) {
  return `
    <table style="width: 100%; border-collapse: collapse;">
      ${infoRow('Client', task.clientName)}
      ${infoRow('Category', task.category)}
      ${infoRow('Description', task.description)}
      ${infoRow('Deadline', new Date(task.deadline).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }))}
      ${task.assignedBy ? infoRow('Assigned By', task.assignedBy) : ''}
      ${task.teamLeader ? infoRow('Team Leader', task.teamLeader) : ''}
      ${task.status ? infoRow('Status', statusBadge(task.status)) : ''}
    </table>
  `
}

function statusBadge(status) {
  const colors = {
    ASSIGNED: { bg: '#eff6ff', text: '#1d4ed8' },
    PROCESSING: { bg: '#fefce8', text: '#a16207' },
    COMPLETED: { bg: '#f0fdf4', text: '#15803d' },
    ON_HOLD: { bg: '#fff7ed', text: '#c2410c' },
    REVISION: { bg: '#fef2f2', text: '#dc2626' },
  }
  const c = colors[status] || { bg: '#f4f4f5', text: '#52525b' }
  return `<span style="background: ${c.bg}; color: ${c.text}; padding: 2px 10px; border-radius: 12px; font-size: 12px; font-weight: 600;">${status}</span>`
}

function actionButton(text, href) {
  return `
    <div style="margin-top: 20px;">
      <a href="${href}" style="display: inline-block; background: #18181b; color: #fff; padding: 10px 20px; border-radius: 8px; text-decoration: none; font-size: 14px; font-weight: 500;">${text}</a>
    </div>
  `
}

// ──────────────────────────────────────────
// Email Notification Functions
// ──────────────────────────────────────────

export async function sendTaskAssignedEmail({ leaderEmail, leaderName, task }) {
  const subject = `New Task Assigned — ${task.clientName} (${task.category})`
  const html = emailLayout('New Task Assigned to You', `
    <p style="color: #52525b; font-size: 14px; margin: 0 0 16px;">
      Hi ${leaderName}, a new task has been assigned to you.
    </p>
    ${taskTable(task)}
    ${actionButton('View Tasks', `${appUrl}/leader/tasks`)}
  `)

  await sendMail({ to: leaderEmail, subject, html })
}

export async function sendStatusChangeEmail({ recipientEmail, recipientName, task, oldStatus, newStatus }) {
  const subject = `Task Status Updated — ${task.clientName} (${oldStatus} → ${newStatus})`
  const html = emailLayout('Task Status Changed', `
    <p style="color: #52525b; font-size: 14px; margin: 0 0 16px;">
      Hi ${recipientName}, a task status has been updated.
    </p>
    <div style="background: #f4f4f5; border-radius: 8px; padding: 12px 16px; margin-bottom: 16px;">
      <span style="color: #71717a; font-size: 13px;">Status Change: </span>
      ${statusBadge(oldStatus)}
      <span style="color: #a1a1aa; margin: 0 6px;">→</span>
      ${statusBadge(newStatus)}
    </div>
    ${taskTable({ ...task, status: newStatus })}
    ${actionButton('View Task', `${appUrl}`)}
  `)

  await sendMail({ to: recipientEmail, subject, html })
}

export async function sendDscExpiryEmail({ recipientEmail, recipientName, entries, daysLeft }) {
  const urgency =
    daysLeft <= 0 ? 'EXPIRED' :
    daysLeft === 1 ? 'Expires tomorrow' :
    `Expires in ${daysLeft} days`
  const urgencyColor = daysLeft <= 0 ? '#dc2626' : daysLeft <= 7 ? '#ea580c' : '#a16207'

  const rows = (Array.isArray(entries) ? entries : [entries]).map(e => `
    <tr>
      <td style="padding: 8px 12px 8px 0; color: #18181b; font-size: 14px; font-weight: 500;">
        ${escapeHtml(e.clientName || '—')}
      </td>
      <td style="padding: 8px 0; color: #52525b; font-size: 13px;">
        ${escapeHtml(e.dscClass || e.type || '—')}
      </td>
      <td style="padding: 8px 0 8px 12px; color: #18181b; font-size: 13px; white-space: nowrap;">
        ${e.validity ? new Date(e.validity).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
      </td>
    </tr>
  `).join('')

  const subject = `${daysLeft <= 0 ? '⚠ DSC EXPIRED' : '⏰ DSC expiring soon'} — ${(Array.isArray(entries) ? entries[0]?.clientName : entries?.clientName) || ''}`
  const html = emailLayout('DSC expiry reminder', `
    <p style="color: #52525b; font-size: 14px; margin: 0 0 16px;">
      Hi ${escapeHtml(recipientName || 'there')}, the following Digital Signature Certificate(s) need attention.
    </p>
    <div style="background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 12px 16px; margin-bottom: 16px;">
      <span style="color: ${urgencyColor}; font-size: 14px; font-weight: 600;">${urgency}</span>
    </div>
    <table style="width: 100%; border-collapse: collapse; margin-bottom: 16px;">
      <thead>
        <tr style="border-bottom: 1px solid #e4e4e7;">
          <th style="padding: 6px 12px 6px 0; text-align: left; color: #71717a; font-size: 12px; font-weight: 500; text-transform: uppercase;">Client</th>
          <th style="padding: 6px 0; text-align: left; color: #71717a; font-size: 12px; font-weight: 500; text-transform: uppercase;">Class / Type</th>
          <th style="padding: 6px 0 6px 12px; text-align: left; color: #71717a; font-size: 12px; font-weight: 500; text-transform: uppercase;">Validity</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
    ${actionButton('Open DSC tracker', `${appUrl}/app/dsc`)}
  `)
  await sendMail({ to: recipientEmail, subject, html })
}

export async function sendDeadlineReminderEmail({ recipientEmail, recipientName, task, daysLeft }) {
  const urgency = daysLeft <= 0 ? 'OVERDUE' : daysLeft === 1 ? 'Due Tomorrow' : `Due in ${daysLeft} days`
  const urgencyColor = daysLeft <= 0 ? '#dc2626' : daysLeft <= 2 ? '#ea580c' : '#a16207'

  const subject = `${daysLeft <= 0 ? '⚠ OVERDUE' : '⏰ Deadline Reminder'} — ${task.clientName} (${task.category})`
  const html = emailLayout('Deadline Reminder', `
    <p style="color: #52525b; font-size: 14px; margin: 0 0 16px;">
      Hi ${recipientName}, you have a task with an upcoming deadline.
    </p>
    <div style="background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 12px 16px; margin-bottom: 16px;">
      <span style="color: ${urgencyColor}; font-size: 14px; font-weight: 600;">${urgency}</span>
    </div>
    ${taskTable(task)}
    ${actionButton('View Task', `${appUrl}`)}
  `)

  await sendMail({ to: recipientEmail, subject, html })
}

export async function sendSupportRequestEmail({ to, requesterName, requesterEmail, requesterRole, subject, message }) {
  const safeSubject = escapeHtml(subject)
  const safeName = escapeHtml(requesterName || 'Unknown user')
  const safeEmail = escapeHtml(requesterEmail || '—')
  const safeRole = escapeHtml(requesterRole || '—')
  const safeMessage = escapeHtml(message).replace(/\r?\n/g, '<br />')

  const emailSubject = `Support Request — ${subject}`
  const html = emailLayout('New Support Request', `
    <p style="color: #52525b; font-size: 14px; margin: 0 0 16px;">
      A user has submitted a support request from the Bizotic app.
    </p>
    <table style="width: 100%; border-collapse: collapse;">
      ${infoRow('From', safeName)}
      ${infoRow('Email', safeEmail)}
      ${infoRow('Role', safeRole)}
      ${infoRow('Subject', safeSubject)}
    </table>
    <div style="margin-top: 16px; background: #f4f4f5; border-radius: 8px; padding: 12px 16px;">
      <p style="color: #71717a; font-size: 12px; margin: 0 0 6px; text-transform: uppercase; letter-spacing: 0.04em;">Message</p>
      <p style="color: #18181b; font-size: 14px; line-height: 1.55; margin: 0;">${safeMessage}</p>
    </div>
  `)

  await sendMail({ to, subject: emailSubject, html, replyTo: requesterEmail || undefined })
}

export async function sendVerificationEmail({ to, name, verifyUrl }) {
  const subject = 'Verify your Bizotic account'
  const html = emailLayout('Confirm your email', `
    <p style="color: #52525b; font-size: 14px; margin: 0 0 16px;">
      Hi ${escapeHtml(name || 'there')}, welcome to Bizotic. Please confirm your
      email address to activate your workspace.
    </p>
    <p style="color: #71717a; font-size: 13px; margin: 0;">
      This link expires in 24 hours. If you didn't create this account, you can ignore this email.
    </p>
    ${actionButton('Verify email', verifyUrl)}
  `)
  await sendMail({ to, subject, html })
}

export async function sendPasswordResetEmail({ to, name, resetUrl }) {
  const subject = 'Reset your Bizotic password'
  const html = emailLayout('Reset your password', `
    <p style="color: #52525b; font-size: 14px; margin: 0 0 16px;">
      Hi ${escapeHtml(name || 'there')}, click the button below to choose a new password.
    </p>
    <p style="color: #71717a; font-size: 13px; margin: 0 0 8px;">
      This link expires in 60 minutes and can only be used once.
    </p>
    ${actionButton('Reset password', resetUrl)}
    <p style="color: #71717a; font-size: 13px; margin-top: 16px;">
      If you didn't request this, ignore this email — your password stays the same.
    </p>
  `)
  await sendMail({ to, subject, html })
}

export async function sendPasswordChangedEmail({ to, name, ipAddress }) {
  const subject = 'Your Bizotic password was changed'
  const ipLine = ipAddress
    ? ` from IP <strong style="color:#18181b;">${escapeHtml(ipAddress)}</strong>`
    : ''
  const html = emailLayout('Password changed', `
    <p style="color: #52525b; font-size: 14px; margin: 0 0 16px;">
      Hi ${escapeHtml(name || 'there')}, your Bizotic password was just changed${ipLine}.
    </p>
    <p style="color: #71717a; font-size: 13px; margin: 0;">
      If this wasn't you, reply to this email or contact
      <a href="mailto:support@bizotic.in" style="color:#18181b;">support@bizotic.in</a>
      immediately.
    </p>
  `)
  await sendMail({ to, subject, html })
}

// ── Phase 2: lead alerts, trial drip, portal ──────────────────────

export async function sendDemoSalesAlert({ to, lead }) {
  const html = emailLayout('New demo request (verified)', `
    <p style="color:#52525b;font-size:14px;margin:0 0 16px;">A verified demo request just came in.</p>
    <table style="width:100%;border-collapse:collapse;">
      ${infoRow('Name', escapeHtml(lead.name))}
      ${infoRow('Phone', escapeHtml(lead.phone))}
      ${infoRow('Firm size', escapeHtml(lead.firmSize || '—'))}
      ${infoRow('Product', escapeHtml(lead.product || '—'))}
    </table>
  `)
  await sendMail({ to, subject: `Demo request — ${lead.name}`, html })
}

export async function sendTrialWelcome({ to, name }) {
  const html = emailLayout('Welcome to Bizotic', `
    <p style="color:#52525b;font-size:14px;margin:0 0 16px;">Hi ${escapeHtml(name || 'there')}, your 14-day trial is live. Let's get your firm set up.</p>
    <p style="color:#52525b;font-size:14px;margin:0 0 8px;">Start by adding your first client, syncing a GSTIN, and sending an invoice.</p>
    ${actionButton('Open Bizotic', `${appUrl}/admin/dashboard`)}
  `)
  await sendMail({ to, subject: 'Welcome to Bizotic — your trial is live', html })
}

export async function sendTrialGstinNudge({ to, name }) {
  const html = emailLayout('Sync your first GSTIN', `
    <p style="color:#52525b;font-size:14px;margin:0 0 16px;">Hi ${escapeHtml(name || 'there')}, connect a client's GSTIN to pull their filings and notices straight from the portal.</p>
    ${actionButton('Sync a GSTIN', `${appUrl}/app/gst`)}
  `)
  await sendMail({ to, subject: 'Pull GST filings in a few clicks', html })
}

export async function sendTrialTeamNudge({ to, name }) {
  const html = emailLayout('Add your team', `
    <p style="color:#52525b;font-size:14px;margin:0 0 16px;">Hi ${escapeHtml(name || 'there')}, invite your colleagues so work can be assigned and tracked together.</p>
    ${actionButton('Invite your team', `${appUrl}/admin/users`)}
  `)
  await sendMail({ to, subject: 'Bring your team into Bizotic', html })
}

export async function sendTrialStatus({ to, name, daysLeft }) {
  const html = emailLayout('How is your trial going?', `
    <p style="color:#52525b;font-size:14px;margin:0 0 16px;">Hi ${escapeHtml(name || 'there')}, you have ${daysLeft} day(s) left on your trial. Questions? Just reply.</p>
    ${actionButton('Open Bizotic', `${appUrl}/admin/dashboard`)}
  `)
  await sendMail({ to, subject: `Your Bizotic trial — ${daysLeft} days left`, html })
}

export async function sendTrialEndingSoon({ to, name }) {
  const html = emailLayout('Your trial ends soon', `
    <p style="color:#52525b;font-size:14px;margin:0 0 16px;">Hi ${escapeHtml(name || 'there')}, your trial is ending. Pick a plan to keep your data and your team working without interruption.</p>
    ${actionButton('Choose a plan', `${appUrl}/pricing`)}
  `)
  await sendMail({ to, subject: 'Your Bizotic trial is ending — keep going', html })
}

export async function sendPortalInvite({ to, clientName, firmName, loginUrl }) {
  const html = emailLayout('Your client portal access', `
    <p style="color:#52525b;font-size:14px;margin:0 0 16px;">Hi ${escapeHtml(clientName || 'there')}, ${escapeHtml(firmName || 'your accountant')} has given you access to their client portal — track your filings, view invoices and share documents securely.</p>
    <p style="color:#71717a;font-size:13px;margin:0;">Sign in with this email; we'll send a one-time code each time.</p>
    ${actionButton('Open the portal', loginUrl)}
  `)
  await sendMail({ to, subject: `${firmName || 'Your accountant'} invited you to their client portal`, html })
}

export async function sendPortalDocumentShared({ to, clientName, fileName, firmName }) {
  const html = emailLayout('A new document is available', `
    <p style="color:#52525b;font-size:14px;margin:0 0 16px;">Hi ${escapeHtml(clientName || 'there')}, ${escapeHtml(firmName || 'your accountant')} has shared a document with you${fileName ? `: <strong>${escapeHtml(fileName)}</strong>` : ''}.</p>
    <p style="color:#71717a;font-size:13px;margin:0;">Sign in to your client portal to view or download it.</p>
    ${actionButton('Open the portal', `${appUrl}/portal/documents`)}
  `)
  await sendMail({ to, subject: 'A new document is available in your portal', html })
}

export async function sendPortalDocumentRequested({ to, clientName, title, dueDate, firmName }) {
  const due = dueDate ? new Date(dueDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : null
  const html = emailLayout('A document has been requested', `
    <p style="color:#52525b;font-size:14px;margin:0 0 16px;">Hi ${escapeHtml(clientName || 'there')}, ${escapeHtml(firmName || 'your accountant')} has requested a document from you: <strong>${escapeHtml(title || '')}</strong>${due ? ` (needed by ${escapeHtml(due)})` : ''}.</p>
    <p style="color:#71717a;font-size:13px;margin:0;">Sign in to your client portal and upload it under "Requests".</p>
    ${actionButton('Upload now', `${appUrl}/portal/requests`)}
  `)
  await sendMail({ to, subject: 'Your accountant requested a document', html })
}

export async function sendPortalOtp({ to, code }) {
  const html = emailLayout('Your portal login code', `
    <p style="color:#52525b;font-size:14px;margin:0 0 16px;">Use this code to sign in to the client portal:</p>
    <p style="font-size:28px;font-weight:700;letter-spacing:4px;color:#18181b;margin:0 0 16px;">${escapeHtml(code)}</p>
    <p style="color:#71717a;font-size:13px;margin:0;">This code expires in 10 minutes. If you didn't request it, ignore this email.</p>
  `)
  await sendMail({ to, subject: 'Your Bizotic portal login code', html })
}

export async function sendProfileRequestEmail({ adminEmail, adminName, requesterName, changes }) {
  const changeList = changes.map(c => `<li style="color: #52525b; font-size: 14px; margin: 4px 0;">${c}</li>`).join('')

  const subject = `Profile Change Request — ${requesterName}`
  const html = emailLayout('New Profile Change Request', `
    <p style="color: #52525b; font-size: 14px; margin: 0 0 16px;">
      Hi ${adminName}, <strong>${requesterName}</strong> has submitted a profile change request.
    </p>
    <ul style="padding-left: 20px; margin: 0 0 16px;">${changeList}</ul>
    ${actionButton('Review Requests', `${appUrl}/admin/profile-requests`)}
  `)

  await sendMail({ to: adminEmail, subject, html })
}
