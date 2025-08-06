import { logger } from "../logger.js";

class F5XCError extends Error { }

export default class F5XCClient {
  private baseUrl: string;
  private apiKey: string;
  private namespace: string;

  constructor(baseUrl: string, apiKey: string, namespace: string) {
    this.baseUrl = baseUrl;
    this.apiKey = apiKey;
    this.namespace = namespace;
  }

  async uploadCertificate(certificate: string, privateKey: string, commonName: string, idCertificate: string, isRenew: boolean): Promise<string> {
    logger.info("Uploading certificate to F5XC");
    logger.debug(`Certificate: ${certificate}`);
    logger.debug(`Private Key: ${privateKey}`);
    logger.debug(`Common Name: ${commonName}`);

    try {
      const payload = {
        "metadata": {
          "name": commonName.replaceAll(".", "-"),
          "disable": false,
          "namespace": this.namespace,
          "labels": {
            "idCertificate": idCertificate,
          }
        },
        "spec": {
          "certificate_url": `string:///${Buffer.from(certificate, "utf-8").toString("base64")}`,
          "disable_ocsp_stapling": {},
          "private_key": {
            "blindfold_secret_info": {
              "location": `string:///${privateKey}`
            }
          }
        }
      };
      const url = isRenew ? `${this.baseUrl}/api/config/namespaces/${this.namespace}/certificates/${commonName.replaceAll(".", "-")}` : `${this.baseUrl}/api/config/namespaces/${this.namespace}/certificates`;
      logger.debug(`Payload for F5XC: ${JSON.stringify(payload)}`);
      logger.debug(`Sending request to F5XC: ${url}`);

      const response = await fetch(url, {
        method: isRenew ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `APIToken ${this.apiKey}`
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        throw new F5XCError(`Failed to upload certificate: ${response.statusText}`);
      }
      if (isRenew) {
        logger.info("Certificate renewed successfully");
        return ""
      }
      const responseData = await response.json() as { system_metadata: { uid: string } };
      logger.debug(`Response data: ${JSON.stringify(responseData)}`);
      logger.info("Certificate uploaded successfully");
      return responseData.system_metadata.uid;
    } catch (error) {
      logger.error(`Error uploading certificate: ${(error as Error).message}`);
      throw new F5XCError(`Failed to upload certificate: ${(error as Error).message}`);
    }
  }

  async getCertificate(commonName: string): Promise<Record<string, unknown>> {
    const name = commonName.replaceAll(".", "-");
    logger.info(`Fetching certificate from F5XC: ${name}`);
    try {
      const response = await fetch(`${this.baseUrl}/api/config/namespaces/${this.namespace}/certificates/${name}`, {
        method: "GET",
        headers: {
          "Authorization": `APIToken ${this.apiKey}`
        }
      });

      if (!response.ok) {
        throw new F5XCError(`Failed to fetch certificate: ${response.statusText}`);
      }

      logger.debug(`Response from F5XC: ${response.status}`);
      const responseData = await response.json();
      logger.debug(`Response data: ${JSON.stringify(responseData)}`);
      const data = responseData as { spec: { infos: [Record<string, unknown>] } };

      logger.info("Certificate fetched successfully");
      return data.spec.infos[0];
    } catch (error) {
      logger.error(`Error fetching certificate: ${(error as Error).message}`);
      throw new F5XCError(`Failed to fetch certificate: ${(error as Error).message}`);
    }
  }
}