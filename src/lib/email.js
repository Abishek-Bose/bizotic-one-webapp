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
