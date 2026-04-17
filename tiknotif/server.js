require("dotenv").config();
const express = require("express");
const { sendEmail } = require("./emailService");
const { startEureka } = require("./eureka-register");

const app = express();
const PORT = Number(process.env.PORT || 8090);
const APP_NAME = process.env.APP_NAME || "TicketFlow Notification Service";
const EUREKA_APP_NAME = process.env.EUREKA_APP_NAME || "TIKNOTIF-SERVICE";

function isEurekaEnabled() {
  const v = (process.env.EUREKA_ENABLED || "").toLowerCase();
  return v === "true" || v === "1" || v === "yes";
}

/** ticketId envoye par Jackson/Feign (number) ou parfois string JSON. */
function normalizeTicketId(body) {
  const raw = body && body.ticketId;
  if (raw === undefined || raw === null) return null;
  if (typeof raw === "number" && Number.isFinite(raw)) return Math.trunc(raw);
  if (typeof raw === "string" && /^\d+$/.test(raw.trim())) return parseInt(raw.trim(), 10);
  return null;
}

let eurekaClient = null;

const metrics = {
  emailsSent: 0,
  emailFailures: 0,
  startedAt: new Date().toISOString(),
};

app.use(express.json());

function isValidEmail(email) {
  if (typeof email !== "string") return false;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email.trim());
}

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function validateTicketNotifyPayload(body) {
  const errors = [];
  if (!body || typeof body !== "object") {
    errors.push("Corps JSON requis.");
    return errors;
  }
  if (!isValidEmail(body.toEmail)) {
    errors.push("toEmail doit etre une adresse email valide.");
  }
  if (normalizeTicketId(body) === null) {
    errors.push("ticketId doit etre un entier.");
  }
  return errors;
}

function displayTitre(body) {
  return isNonEmptyString(body.titre) ? body.titre.trim() : "(sans titre)";
}

function displayDescription(body) {
  return isNonEmptyString(body.description) ? body.description.trim() : "-";
}

function validateSlaWarningPayload(body) {
  const errors = [];

  if (!isValidEmail(body.toEmail)) {
    errors.push("toEmail doit etre une adresse email valide.");
  }
  if (!Number.isInteger(body.ticketId)) {
    errors.push("ticketId doit etre un entier.");
  }
  if (!isNonEmptyString(body.slaDeadline) || Number.isNaN(Date.parse(body.slaDeadline))) {
    errors.push("slaDeadline doit etre une date ISO valide.");
  }
  if (typeof body.remainingMinutes !== "number" || body.remainingMinutes < 0) {
    errors.push("remainingMinutes doit etre un nombre positif ou zero.");
  }

  return errors;
}

app.post("/notify/ticket-created", async (req, res) => {
  try {
    const errors = validateTicketNotifyPayload(req.body);
    if (errors.length > 0) {
      return res.status(400).json({
        message: "Validation error",
        errors,
      });
    }

    const { toEmail } = req.body;
    const ticketId = normalizeTicketId(req.body);
    const titre = displayTitre(req.body);
    const description = displayDescription(req.body);

    const subject = `[TicketFlow] Nouveau ticket assigne #${ticketId} - ${titre}`;
    const text = [
      "Bonjour equipe support,",
      "",
      `Un nouveau ticket vous a ete assigne.`,
      `Ticket ID: ${ticketId}`,
      `Titre: ${titre}`,
      `Description: ${description}`,
      "",
      "Merci,",
      "TicketFlow",
    ].join("\n");

    const html = `
      <p>Bonjour equipe support,</p>
      <p>Un nouveau ticket vous a ete assigne.</p>
      <ul>
        <li><strong>Ticket ID:</strong> ${ticketId}</li>
        <li><strong>Titre:</strong> ${titre}</li>
        <li><strong>Description:</strong> ${description}</li>
      </ul>
      <p>Merci,<br/>TicketFlow</p>
    `;

    await sendEmail({
      toEmail,
      subject,
      text,
      html,
      context: "ticket-created",
    });

    metrics.emailsSent += 1;

    return res.status(200).json({
      message: "Notification ticket-created envoyee avec succes.",
      data: { toEmail, ticketId },
    });
  } catch (error) {
    metrics.emailFailures += 1;
    return res.status(500).json({
      message: "Echec lors de l'envoi de la notification ticket-created.",
      error: error.message,
    });
  }
});

/** Assignation d'un ticket a un utilisateur (email = celui du user en base). */
app.post("/notify/ticket-assigned", async (req, res) => {
  try {
    const errors = validateTicketNotifyPayload(req.body);
    if (errors.length > 0) {
      return res.status(400).json({
        message: "Validation error",
        errors,
      });
    }

    const { toEmail } = req.body;
    const ticketId = normalizeTicketId(req.body);
    const titre = displayTitre(req.body);
    const description = displayDescription(req.body);

    const subject = `[TicketFlow] Ticket #${ticketId} — assignation`;
    const text = [
      "Bonjour,",
      "",
      `Un ticket vous a ete assigne.`,
      `Ticket ID: ${ticketId}`,
      `Titre: ${titre}`,
      `Description: ${description}`,
      "",
      "Merci,",
      "TicketFlow",
    ].join("\n");

    const html = `
      <p>Bonjour,</p>
      <p>Un ticket vous a ete <strong>assigne</strong>.</p>
      <ul>
        <li><strong>Ticket ID:</strong> ${ticketId}</li>
        <li><strong>Titre:</strong> ${titre}</li>
        <li><strong>Description:</strong> ${description}</li>
      </ul>
      <p>Merci,<br/>TicketFlow</p>
    `;

    await sendEmail({
      toEmail,
      subject,
      text,
      html,
      context: "ticket-assigned",
    });

    metrics.emailsSent += 1;

    return res.status(200).json({
      message: "Notification ticket-assigned envoyee avec succes.",
      data: { toEmail, ticketId },
    });
  } catch (error) {
    metrics.emailFailures += 1;
    return res.status(500).json({
      message: "Echec lors de l'envoi de la notification ticket-assigned.",
      error: error.message,
    });
  }
});

app.post("/notify/sla-warning", async (req, res) => {
  try {
    const errors = validateSlaWarningPayload(req.body);
    if (errors.length > 0) {
      return res.status(400).json({
        message: "Validation error",
        errors,
      });
    }

    const { toEmail, ticketId, slaDeadline, remainingMinutes } = req.body;

    const subject = `[TicketFlow] Alerte SLA ticket #${ticketId}`;
    const text = [
      "Bonjour equipe support,",
      "",
      `Le SLA du ticket #${ticketId} approche du depassement.`,
      `Deadline SLA: ${slaDeadline}`,
      `Temps restant: ${remainingMinutes} minutes`,
      "",
      "Merci d'intervenir rapidement.",
      "TicketFlow",
    ].join("\n");

    const html = `
      <p>Bonjour equipe support,</p>
      <p>Le SLA du ticket <strong>#${ticketId}</strong> approche du depassement.</p>
      <ul>
        <li><strong>Deadline SLA:</strong> ${slaDeadline}</li>
        <li><strong>Temps restant:</strong> ${remainingMinutes} minutes</li>
      </ul>
      <p>Merci d'intervenir rapidement.<br/>TicketFlow</p>
    `;

    await sendEmail({
      toEmail,
      subject,
      text,
      html,
      context: "sla-warning",
    });

    metrics.emailsSent += 1;

    return res.status(200).json({
      message: "Notification sla-warning envoyee avec succes.",
      data: { toEmail, ticketId, remainingMinutes },
    });
  } catch (error) {
    metrics.emailFailures += 1;
    return res.status(500).json({
      message: "Echec lors de l'envoi de la notification sla-warning.",
      error: error.message,
    });
  }
});

app.get("/health", (req, res) => {
  res.status(200).json({
    status: "UP",
    service: APP_NAME,
    timestamp: new Date().toISOString(),
    smtpConfigured: Boolean(process.env.SMTP_PASSWORD),
    discovery: {
      eurekaEnabled: isEurekaEnabled(),
      eurekaServiceUrl: process.env.EUREKA_SERVICE_URL || null,
      eurekaAppName: EUREKA_APP_NAME,
    },
  });
});

app.get("/metrics", (req, res) => {
  res.status(200).json({
    service: APP_NAME,
    emailsSent: metrics.emailsSent,
    emailFailures: metrics.emailFailures,
    startedAt: metrics.startedAt,
    now: new Date().toISOString(),
  });
});

app.use((req, res) => {
  res.status(404).json({
    message: "Route introuvable.",
  });
});

app.listen(PORT, () => {
  console.log(
    `[${new Date().toISOString()}] ${APP_NAME} demarre sur le port ${PORT} (Eureka: ${
      isEurekaEnabled() ? "active" : "inactive"
    })`
  );

  if (isEurekaEnabled()) {
    let eu;
    try {
      eu = new URL(process.env.EUREKA_SERVICE_URL || "http://localhost:8761/eureka/");
    } catch (e) {
      console.error("[Eureka] EUREKA_SERVICE_URL invalide:", process.env.EUREKA_SERVICE_URL);
      return;
    }
    const eurekaHost = eu.hostname;
    const eurekaPort = eu.port
      ? Number(eu.port)
      : eu.protocol === "https:"
        ? 443
        : 80;
    eurekaClient = startEureka({
      port: PORT,
      appName: EUREKA_APP_NAME,
      eurekaHost,
      eurekaPort,
    });
  } else {
    console.log(
      "[Eureka] Desactive (EUREKA_ENABLED). Definir EUREKA_ENABLED=true pour lb://TIKNOTIF-SERVICE."
    );
  }
});

function shutdown(signal) {
  console.log(`[${signal}] Arret...`);
  if (eurekaClient && typeof eurekaClient.stop === "function") {
    eurekaClient.stop(() => process.exit(0));
    setTimeout(() => process.exit(0), 3000);
  } else {
    process.exit(0);
  }
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
