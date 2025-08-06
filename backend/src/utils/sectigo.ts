import { logger } from "../logger.js";

class SectigoClientError extends Error { }

export default class SectigoCA {
  private baseUrl: string;
  private clientID: string;
  private clientSecret: string;
  private tokenEndpoint: string;
  private accessToken: string | null = null;

  constructor(baseUrl: string, clientID: string, clientSecret: string, tokenEndpoint: string) {
    this.baseUrl = baseUrl;
    this.clientID = clientID;
    this.clientSecret = clientSecret;
    this.tokenEndpoint = tokenEndpoint;
  }

  private async ensureAuthenticated(): Promise<void> {
    if (!this.accessToken) {
      await this.initializeClient();
    }
  }

  private async initializeClient(): Promise<void> {
    logger.debug(`Inizializzazione client con clientID: ${this.clientID}`);
    logger.debug(`Token endpoint: ${this.tokenEndpoint}`);

    try {
      const response = await fetch(this.tokenEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "client_credentials",
          client_id: this.clientID,
          client_secret: this.clientSecret
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Errore HTTP ${response.status}: ${errorText}`);
      }

      const tokenData = await response.json() as { access_token: string };
      this.accessToken = tokenData.access_token;

      logger.info("Client Sectigo autenticato con successo");
      logger.debug(`Access token: ${this.accessToken}`);
      if (!this.accessToken) {
        throw new SectigoClientError("Access token non ricevuto da Sectigo");
      }
    } catch (e: any) {
      logger.error(`Errore durante l'autenticazione: ${e.message}`);
      throw new SectigoClientError(`Impossibile autenticare il client: ${e.message}`);
    }
  }

  async signCertificate(csrPem: string, idSectigo = null): Promise<string> {
    await this.ensureAuthenticated();

    logger.info("Invio CSR a Sectigo");
    logger.debug(`CSR: ${csrPem}`);
    const url = idSectigo === null ? `${this.baseUrl}/api/v1/certificates` : `${this.baseUrl}/api/v1/certificates/${idSectigo}/renew`;
    const payload = {
      csr: csrPem,
      // Aggiungi altri campi richiesti da Sectigo qui
    };
    const headers = { "Content-Type": "application/json", "Authorization": `Bearer ${this.accessToken}` };
    logger.debug(`Payload per Sectigo: ${JSON.stringify(payload)}`);
    logger.debug(`URL per Sectigo: ${url}`);
    logger.debug(`Headers per Sectigo: ${JSON.stringify(headers)}`);

    const response = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const errorText = await response.text();
      logger.error(`Errore nella richiesta a Sectigo: ${response.status} - ${errorText}`);
      throw new SectigoClientError(`Errore nella richiesta a Sectigo: ${response.status} - ${errorText}`);
    }

    const data = await response.json() as { certId: string };
    logger.debug(`Risposta da Sectigo: ${JSON.stringify(data)}`);

    if (!data || !data.certId) {
      logger.error("Sectigo non ha restituito un ID certificato valido");
      throw new SectigoClientError("Sectigo non ha restituito un ID certificato valido");
    }

    const certId = data.certId;

    logger.info("CSR inviato con successo a Sectigo");
    logger.debug(`ID certificato restituito da Sectigo: ${certId}`);
    return certId;
  }

  async checkStatus(requestId: string) {
    await this.ensureAuthenticated();

    logger.info(`Controllo stato della richiesta con ID: ${requestId}`);
    const url = `${this.baseUrl}/api/v1/certificates/${requestId}/status`;
    const headers = { "Authorization": `Bearer ${this.accessToken}` };
    logger.debug(`URL per Sectigo: ${url}`);
    logger.debug(`Headers per Sectigo: ${JSON.stringify(headers)}`);

    const response = await fetch(url, { method: "GET", headers });
    if (!response.ok) {
      const errorText = await response.text();
      logger.error(`Errore nella richiesta a Sectigo: ${response.status} - ${errorText}`);
      throw new SectigoClientError(`Errore nella richiesta a Sectigo: ${response.status} - ${errorText}`);
    }

    const data = await response.json() as { status: string };
    logger.debug(`Stato della richiesta: ${JSON.stringify(data)}`);

    if (!data || !data.status) {
      logger.error("Sectigo non ha restituito uno stato valido per la richiesta");
      throw new SectigoClientError("Sectigo non ha restituito uno stato valido per la richiesta");
    }

    logger.info(`Stato della richiesta con ID ${requestId}: ${data.status}`);
    return data.status.toLocaleLowerCase() === "issued";
  }

  async getCertificate(requestId: string) {
    await this.ensureAuthenticated();

    logger.info(`Recupero certificato con ID: ${requestId}`);
    const url = `${this.baseUrl}/api/v1/certificates/${requestId}`;
    const headers = { "Authorization": `Bearer ${this.accessToken}` };

    const response = await fetch(url, { method: "GET", headers });
    if (!response.ok) {
      const errorText = await response.text();
      logger.error(`Errore nella richiesta a Sectigo: ${response.status} - ${errorText}`);
      throw new SectigoClientError(`Errore nella richiesta a Sectigo: ${response.status} - ${errorText}`);
    }

    const data = await response.text();
    logger.debug(`Certificato restituito da Sectigo: ${data}`);

    if (!data) {
      logger.error("Sectigo non ha restituito un certificato valido");
      throw new SectigoClientError("Sectigo non ha restituito un certificato valido");
    }

    logger.info(`Certificato con ID ${requestId} recuperato con successo`);
    return data;
  }

  async renewCertificate(requestId: string, csrPem: string) {
    await this.ensureAuthenticated();

    logger.info(`Richiesta di rinnovo certificato con ID: ${requestId}`);
    const url = `${this.baseUrl}/api/v1/certificates/${requestId}/renew`;
    const headers = { "Authorization": `Bearer ${this.accessToken}`, "Content-Type": "application/json" };
    const body = JSON.stringify({ csr: csrPem });

    const response = await fetch(url, { method: "POST", headers });
    if (!response.ok) {
      const errorText = await response.text();
      logger.error(`Errore nella richiesta a Sectigo: ${response.status} - ${errorText}`);
      throw new SectigoClientError(`Errore nella richiesta a Sectigo: ${response.status} - ${errorText}`);
    }

    const data = await response.json() as { certId: string };

    logger.debug(`Risposta da Sectigo per rinnovo: ${JSON.stringify(data)}`);
    if (!data || !data.certId) {
      logger.error("Sectigo non ha restituito un ID certificato valido per il rinnovo");
      throw new SectigoClientError("Sectigo non ha restituito un ID certificato valido per il rinnovo");
    }

    const certId = data.certId;
    logger.info(`Rinnovo del certificato con ID ${requestId} avvenuto con successo, nuovo ID: ${certId}`);
    return certId;
  }
}
