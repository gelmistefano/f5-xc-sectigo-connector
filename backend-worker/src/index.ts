import { setTimeout } from "timers/promises";
import { logger } from "./logger.js";
import type { CertificateRequest } from "./certificate.model.js";

const API_URL = process.env.BACKEND_URL || "http://nginx/api/v2/certificates";
const SLEEP_INTERVAL = parseInt(process.env.WORKER_SLEEP || "30", 10);

async function runWorker() {
  while (true) {
    await setTimeout(SLEEP_INTERVAL * 1000);
    try {
      // 1. cerca un item accettato
      const res = await fetch(`${API_URL}?status=accepted&sort=asc&limit=1`);
      const response = await res.json() as { items: CertificateRequest[], count: number, error: boolean };
      logger.debug(`Fetched items: ${JSON.stringify(response)}`);
      logger.debug(`Number of items fetched: ${response.count}`);

      if (response.items.length === 0) {
        logger.info(`Nessun item trovato, sleep ${SLEEP_INTERVAL}s`);
        continue;
      }

      const item = response.items[0];
      logger.info(`Processing item ${item?._id} with status ${item?.status}`);
      if (item?._id === undefined) {
        logger.error("Item ID is undefined, skipping...");
        continue;
      }


      // 1. Genera CSR
      const req_csr = await fetch(`${API_URL}/${item._id}/csr`, { method: "PATCH" });
      if (!req_csr.ok) {
        logger.error(`Failed to update CSR status for item ${item._id}`);
        logger.debug(`Response from CSR update: ${JSON.stringify(await req_csr.json())}`);
        continue;
      }
      logger.info(`Item ${item._id} status updated to csr_generated`);
      logger.debug(`Response from CSR update: ${JSON.stringify(await req_csr.json())}`);

      // 3. firma certificato
      const req_sectigo = await fetch(`${API_URL}/${item._id}/sign`, { method: "PATCH" });
      if (!req_sectigo.ok) {
        logger.error(`Failed to sign Sectigo for item ${item._id}`);
        logger.debug(`Response from Sectigo sign: ${JSON.stringify(await req_sectigo.json())}`);
        continue;
      }
      logger.info(`Item ${item._id} Sent to be signed with Sectigo`);
      logger.debug(`Response from Sectigo sign: ${JSON.stringify(await req_sectigo.json())}`);

      // 4. Verifica lo stato della firma
      let attempts = 10;
      let signed = false;
      while (attempts > 0 && !signed) {
        const statusRes = await fetch(`${API_URL}/${item._id}/sign`);
        if (!statusRes.ok) {
          logger.error(`Failed to get sign status for item ${item._id}`);
          logger.debug(`Response from status check: ${JSON.stringify(await statusRes.json())}`);
          attempts--;
          await setTimeout(2000); // wait 2 seconds before retrying
          break;
        }
        const statusData = await statusRes.json() as { status: string };
        if (statusData.status !== "sectigo_signed") {
          logger.warn(`Item ${item._id} not issued yet, current status: ${statusData.status}`);
          attempts--;
          await setTimeout(2000); // wait 2 seconds before retrying
          continue;
        } else {
          signed = true;
          logger.info(`Item ${item._id} signed successfully`);
        }
      }
      if (!signed) {
        logger.error(`Item ${item._id} could not be signed after multiple attempts`);
        continue;
      }

      // 5. Scarica il certificato
      const certRes = await fetch(`${API_URL}/${item._id}/certificate`);

      if (!certRes.ok) {
        logger.error(`Failed to download certificate for item ${item._id}`);
        logger.debug(`Response from certificate download: ${JSON.stringify(await certRes.json())}`);
        continue;
      }
      logger.info(`Certificate for item ${item._id} downloaded successfully`);
      logger.debug(`Certificate response: ${JSON.stringify(await certRes.json())}`);

      // 6. Carica su F5XC
      const req_f5xc = await fetch(`${API_URL}/${item._id}/upload`, { method: "PATCH" });
      if (!req_f5xc.ok) {
        logger.error(`Failed to upload certificate to F5XC for item ${item._id}`);
        logger.debug(`Response from F5XC upload: ${JSON.stringify(await req_f5xc.json())}`);
        continue;
      }
      logger.info(`Certificate for item ${item._id} uploaded to F5XC successfully`);
      logger.debug(`Response from F5XC upload: ${JSON.stringify(await req_f5xc.json())}`);
      logger.info(`Item ${item._id} completato con successo`);
    } catch (err: any) {
      logger.error(`Errore nel worker: ${err.message}`);
    }
  }
}

runWorker();
