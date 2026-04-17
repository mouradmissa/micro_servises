const nodemailer = require("nodemailer");

const SMTP_HOST = process.env.SMTP_HOST || "smtp-relay.brevo.com";
const SMTP_PORT = Number(process.env.SMTP_PORT || 587);
const SMTP_USER = process.env.SMTP_USER || "a83f4e001@smtp-brevo.com";
const SMTP_PASSWORD = process.env.SMTP_PASSWORD;
const FROM_EMAIL = process.env.FROM_EMAIL || "no-reply@ticketflow.local";

const transportOptions = {
  host: SMTP_HOST,
  port: SMTP_PORT,
  secure: false,
};
if (SMTP_PASSWORD) {
  transportOptions.auth = {
    user: SMTP_USER,
    pass: SMTP_PASSWORD,
  };
}

const transporter = nodemailer.createTransport(transportOptions);

function formatLog({
  toEmail,
  subject,
  success,
  messageId = null,
  error = null,
  context = null,
}) {
  return {
    timestamp: new Date().toISOString(),
    toEmail,
    subject,
    success,
    messageId,
    error,
    context,
  };
}

async function sendEmail({ toEmail, subject, text, html, context }) {
  if (!SMTP_PASSWORD) {
    const errorMessage = "SMTP_PASSWORD manquant dans les variables d'environnement.";
    console.log(formatLog({ toEmail, subject, success: false, error: errorMessage, context }));
    throw new Error(errorMessage);
  }

  const mailOptions = {
    from: FROM_EMAIL,
    to: toEmail,
    subject,
    text,
    html,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log(
      formatLog({
        toEmail,
        subject,
        success: true,
        messageId: info.messageId,
        context,
      })
    );

    return info;
  } catch (error) {
    console.log(
      formatLog({
        toEmail,
        subject,
        success: false,
        error: error.message,
        context,
      })
    );
    throw error;
  }
}

module.exports = {
  sendEmail,
};
