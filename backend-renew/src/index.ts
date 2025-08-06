import cron from "node-cron";
import { logger } from "./logger";
import { STATUS_CODES } from "http";

const API_URL = process.env.BACKEND_URL || "http://nignx/api/v2/certificates";
const DAYS = parseInt(process.env.RENEW_DAYS || "10", 10);

export interface CSRData {
  commonName: string;
  organizationName?: string;
  organizationalUnit?: string;
  country?: string;
  state?: string;
  locality?: string;
  sans?: string[];
}

export interface Certificate {
  _id: string;
  status: "accepted" | "pending" | "csr_generated";
  privateKey?: string;
  commonName: string;
  organizationName?: string;
  country?: string;
  state?: string;
  locality?: string;
  sans?: string[];
  comment?: string;
  csrData?: CSRData;
  createdAt: Date;
  updatedAt: Date;
  expiresAt?: Date;
}

interface CertificateResponse {
  items: Certificate[];
  count: number;
  error: boolean;
  errorMessage?: string;
}

export async function renewCertificates() {
  logger.info(`Inizio ricerca certificati in scadenza <= ${DAYS} giorni`);

  try {
    const res = await fetch(`${API_URL}/?expiresIn=${DAYS}`);
    if (!res.ok) throw new Error(`API error: ${res.statusText}`);

    const certs = await res.json() as CertificateResponse;

    if (certs.count === 0) {
      logger.info("Nessun certificato da rinnovare.");
      return;
    }

    for (const cert of certs.items) {
      try {
        logger.info(`Rinnovo certificato ${cert._id}`);
        const renewRes = await fetch(`${API_URL}/${cert._id}/renew`, {
          method: "PATCH"
        });

        if (!renewRes.ok) {
          throw new Error(`Errore rinnovo: ${renewRes.statusText}`);
        }

        const data = await renewRes.json() as { status?: string, error?: boolean, errorMessage?: string };
        logger.debug(`Rinnovo certificato ${cert._id} completato: ${JSON.stringify(data)}`);
        if (data.error || data.status !== "accepted") {
          logger.warn(`Errore nel rinnovo del certificato ${cert._id}: ${data.errorMessage}`);
          continue;
        }

        logger.info(`Certificato ${cert._id} rinnovato con successo`);
      } catch (err: any) {
        logger.error(`Errore su ${cert._id}: ${err.message}`);
      }
    }
  } catch (err: any) {
    logger.error(`Errore generale rinnovo: ${err.message}`);
  }
}

const CRON_SCHEDULE = process.env.CRON_SCHEDULE || "0 3 * * *";
// default: ogni giorno alle 03:00

logger.info(`Worker rinnovo avviato, schedule: ${CRON_SCHEDULE}`);

cron.schedule(CRON_SCHEDULE, async () => {
  logger.info("Esecuzione job di rinnovo");
  await renewCertificates();
});
