import { SESClient, SendEmailCommand, SendRawEmailCommand } from '@aws-sdk/client-ses'

const ses = new SESClient({ region: process.env.AWS_REGION })

function isConfigured() {
  return !!(process.env.AWS_REGION && process.env.SES_FROM_EMAIL)
}

export async function sendMail({ to, subject, html, replyTo }) {
  if (!isConfigured()) {
    console.log(`[Email Skipped] To: ${to} | Subject: ${subject}`)
    return
  }

  try {
    await ses.send(new SendEmailCommand({
      Source: process.env.SES_FROM_EMAIL,
      Destination: { ToAddresses: [to] },
      ReplyToAddresses: replyTo ? [replyTo] : undefined,
      Message: {
        Subject: { Data: subject, Charset: 'UTF-8' },
        Body: { Html: { Data: html, Charset: 'UTF-8' } },
      },
    }))
    console.log(`[Email Sent] To: ${to} | Subject: ${subject}`)
  } catch (err) {
    console.error(`[Email Error] To: ${to} | ${err.message}`)
  }
}

export async function sendMailWithAttachment({ to, subject, html, attachments = [] }) {
  if (!isConfigured()) {
    console.log(`[Email Skipped] To: ${to} | Subject: ${subject}`)
    return
  }

  const boundary = `----=_Part_${Date.now()}`
  const from = process.env.SES_FROM_EMAIL

  let rawMessage = [
    `From: ${from}`,
    `To: ${to}`,
    `Subject: ${subject}`,
    `MIME-Version: 1.0`,
    `Content-Type: multipart/mixed; boundary="${boundary}"`,
    '',
    `--${boundary}`,
    'Content-Type: text/html; charset=UTF-8',
    'Content-Transfer-Encoding: 7bit',
    '',
    html,
  ]

  for (const att of attachments) {
    const base64Content = Buffer.isBuffer(att.content)
      ? att.content.toString('base64')
      : Buffer.from(att.content).toString('base64')

    rawMessage.push(
      `--${boundary}`,
      `Content-Type: ${att.contentType || 'application/octet-stream'}; name="${att.filename}"`,
      `Content-Disposition: attachment; filename="${att.filename}"`,
      'Content-Transfer-Encoding: base64',
      '',
      base64Content,
    )
  }

  rawMessage.push(`--${boundary}--`)

  try {
    await ses.send(new SendRawEmailCommand({
      RawMessage: { Data: new TextEncoder().encode(rawMessage.join('\r\n')) },
    }))
    console.log(`[Email Sent] To: ${to} | Subject: ${subject}`)
  } catch (err) {
    console.error(`[Email Error] To: ${to} | ${err.message}`)
  }
}
