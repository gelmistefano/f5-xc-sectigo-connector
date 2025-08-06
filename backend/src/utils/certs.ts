import { execSync } from "child_process";
import fs from "fs";
import os from "os";
import path from "path";

import { generateKeyPairSync } from "crypto";
import { logger } from "../logger.js";
import type { CSRData } from "../models/certificate.model.js";

const ENCRYPTION_SERVICE_URL = "http://nginx/vesctl/encrypt"

export function generateECPrivateKey() {
  logger.info("Generating RSA private key");
  const { privateKey } = generateKeyPairSync("ec", {
    namedCurve: "prime256v1", // puoi usare anche secp384r1 o secp521r1
    privateKeyEncoding: {
      type: "pkcs8",
      format: "pem"
    },
    publicKeyEncoding: { format: "pem", type: "spki" } // obbligatorio per generare la coppia, ma puoi ignorarlo
  });
  logger.debug(`Generated ECDSA private key: ${privateKey}`);
  return privateKey;
}

export async function encryptPrivateKey(privateKey: string): Promise<string> {
  try {
    logger.info("Encrypting private key");
    logger.debug(`Private key to encrypt: ${privateKey}`);
    logger.debug(`Sending private key to encryption service: ${Buffer.from(privateKey, "utf-8").toString("base64")}`);

    // Call the encryption service
    const response = await fetch(ENCRYPTION_SERVICE_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ private_key: Buffer.from(privateKey, "utf-8").toString("base64") })
    });
    if (!response.ok) {
      throw new Error(`Encryption service returned status ${response.status}`);
    }
    const data = await response.json();
    logger.debug(`Encryption service response: ${JSON.stringify(data)}`);

    // Check if the response contains the encrypted key
    if (!(data as { encrypted_key?: string }).encrypted_key) {
      throw new Error("Encryption service did not return an encrypted key");
    }
    return (data as { encrypted_key: string }).encrypted_key;
  } catch (error) {
    logger.error(`Error encrypting private key: ${(error as Error).message}`);
    throw new Error(`Failed to encrypt private key: ${(error as Error).message}`);
  }
}

export function generateEc256CSR(privateKeyPem: string, csrData: CSRData): string {
  logger.info("Generating EC256 CSR");
  // Percorsi temporanei
  const tmpDir = os.tmpdir();
  const keyPath = path.join(tmpDir, "ec-key.pem");
  const configPath = path.join(tmpDir, "csr.conf");
  const csrPath = path.join(tmpDir, "req.csr");

  // Salva la chiave privata
  fs.writeFileSync(keyPath, privateKeyPem);

  // Costruisci la sezione [alt_names] se ci sono SAN
  let altNamesSection = "";
  if (csrData.sans && csrData.sans.length > 0) {
    altNamesSection = "[alt_names]\n";
    csrData.sans.forEach((name, i) => {
      altNamesSection += `DNS.${i + 1} = ${name}\n`;
    });
  }


  // Crea il file di configurazione
  const configContent = `
[req]
default_bits = 2048
prompt = no
default_md = sha256
req_extensions = req_ext
distinguished_name = dn

[dn]
${csrData.country ? `C = ${csrData.country}` : ""}
${csrData.state ? `ST = ${csrData.state}` : ""}
${csrData.locality ? `L = ${csrData.locality}` : ""}
${csrData.organizationName ? `O = ${csrData.organizationName}` : ""}
${csrData.organizationalUnit ? `OU = ${csrData.organizationalUnit}` : ""}
CN = ${csrData.commonName}

[req_ext]
subjectAltName = @alt_names

${altNamesSection}
`;

  fs.writeFileSync(configPath, configContent);
  logger.debug(`CSR configuration written to ${configPath}`);
  logger.debug(`CSR Config: ${configContent}`);

  // Verifica che OpenSSL sia installato
  try {
    execSync("openssl version");
  } catch (error) {
    logger.error("OpenSSL is not installed or not found in PATH");
    throw new Error("OpenSSL is required to generate the CSR");
  }

  logger.debug(`Using OpenSSL to generate CSR with key: ${keyPath} and config: ${configPath}`);

  // Genera la CSR con OpenSSL
  execSync(
    `openssl req -new -key ${keyPath} -out ${csrPath} -config ${configPath} -sha256`
  );

  const csrPem = fs.readFileSync(csrPath, "utf8");

  // Pulisci i file temporanei
  fs.unlinkSync(keyPath);
  fs.unlinkSync(configPath);
  fs.unlinkSync(csrPath);
  logger.debug(`Generated EC256 CSR: ${csrPem}`);
  logger.info("EC256 CSR generation completed");
  return csrPem.replace(/\n/g, "").trim();
}