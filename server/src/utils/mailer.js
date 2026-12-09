import nodemailer from 'nodemailer';

function createTransporter() {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (SMTP_HOST && SMTP_USER && SMTP_PASS) {
    return {
      configured: true,
      transporter: nodemailer.createTransport({
        host: SMTP_HOST,
        port: Number(SMTP_PORT) || 587,
        secure: Number(SMTP_PORT) === 465,
        auth: {
          user: SMTP_USER,
          pass: SMTP_PASS,
        },
      }),
    };
  }

  return {
    configured: false,
    transporter: nodemailer.createTransport({ jsonTransport: true }),
  };
}

/**
 * Send registration confirmation email to a participant.
 * Never throws on transient SMTP failure so a saved registration is not lost.
 */
export async function sendRegistrationConfirmationEmail({
  to,
  participantName,
  event,
  ticketCategoryName,
  registrationCode,
}) {
  if (!to) {
    return { sent: false, reason: 'No participant email provided' };
  }

  try {
    const { configured, transporter } = createTransporter();
    const formattedDate = event.eventDate
      ? new Date(event.eventDate).toLocaleDateString('en-IN', {
          weekday: 'short',
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })
      : 'TBA';

    const subject = `Registration Confirmed: ${event.title} (${registrationCode})`;
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #0f172a;">
        <h2 style="color: #2563eb;">You're Registered for ${event.title}!</h2>
        <p>Hi ${participantName || 'Participant'},</p>
        <p>Your free registration has been confirmed. Please keep your Registration ID handy at check-in.</p>
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin: 16px 0;">
          <p style="margin: 4px 0;"><strong>Registration ID:</strong> ${registrationCode}</p>
          <p style="margin: 4px 0;"><strong>Ticket Category:</strong> ${ticketCategoryName}</p>
          <p style="margin: 4px 0;"><strong>Date & Time:</strong> ${formattedDate} (${event.startTime} – ${event.endTime})</p>
          <p style="margin: 4px 0;"><strong>${event.mode === 'online' ? 'Platform / Link' : 'Venue'}:</strong> ${event.venue}</p>
        </div>
        <p style="font-size: 13px; color: #475569;">
          Organized by ${event.organizerName} (${event.contactEmail})
        </p>
      </div>
    `;

    const info = await transporter.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER || 'no-reply@eventcraft.local',
      to,
      subject,
      html,
    });

    if (!configured) {
      console.log(`[Mailer Preview] Confirmation email logged for ${to} (${registrationCode})`);
    }

    return {
      sent: configured,
      messageId: info.messageId,
      mode: configured ? 'smtp' : 'preview',
    };
  } catch (err) {
    console.error('Confirmation email error:', err.message);
    return { sent: false, reason: err.message };
  }
}
