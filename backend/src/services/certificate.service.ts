import { connectDB, getRequest, updateStatus } from "../db.js";
import type { CertificateRequest, CSRData } from "../models/certificate.model";
import { ObjectId } from "mongodb";
import { logger } from "../logger.js";
import { encryptPrivateKey, generateECPrivateKey, generateEc256CSR } from "../utils/certs.js";
import SectigoCA from "../utils/sectigo.js";
import F5XCClient from "../utils/f5xc.js";

export async function createRequest(payload: any) {
  const db = await connectDB();
  const collection = db.collection<CertificateRequest>("certificates");

  logger.info("Creating new certificate request");
  logger.debug("Request payload:", payload);
  try {
    // Validate payload if necessary
    if (!payload || typeof payload !== "object" || !payload.common_name || typeof payload.common_name !== "string") {
      throw new Error("Invalid request payload");
    }

    const sans = payload.sans || [payload.common_name];
    if (!Array.isArray(sans) || sans.some(item => typeof item !== "string")) {
      throw new Error("Invalid SANs");
    }

    if (!sans.includes(payload.common_name)) {
      sans.push(payload.common_name);
    }


    const newRequest: CertificateRequest = {
      status: "accepted",
      privateKey: "",
      commonName: payload.common_name,
      organizationName: payload.organization_name || "",
      country: payload.country || "",
      state: payload.state || "",
      locality: payload.locality || "",
      sans: sans,
      comment: payload.comment || "",
      createdAt: new Date(),
      updatedAt: new Date()
    };

    const result = await collection.insertOne(newRequest);
    return result.insertedId;
  } catch (error) {
    logger.error("Error creating certificate request:", (error as Error).message);
    throw new Error(`Failed to create certificate request: ${(error as Error).message}`);
  }
}

export async function generateCSR(id: string) {
  try {
    // Generate Private Key
    const privateKey = generateECPrivateKey();
    if (!privateKey) {
      throw new Error("Failed to generate private key");
    }

    // Get CSR data from the DB
    const certData = await getRequest(id);
    if (!certData) {
      throw new Error("Certificate request not found");
    }

    if (certData.csr && certData.privateKey) {
      logger.warn(`CSR and private key already exist for request ${id}, skipping generation`);
      updateStatus(id, "csr_generated");
      return true;
    }

    logger.info(`Generating CSR for request ${id}`);
    logger.debug(`CSR data: ${JSON.stringify(certData)}`);

    const csrData: CSRData = {
      commonName: certData.commonName,
      organizationName: certData.organizationName,
      country: certData.country,
      state: certData.state,
      locality: certData.locality,
      sans: certData.sans
    };

    // Generate CSR
    const csrPem = generateEc256CSR(privateKey, csrData);

    if (!csrPem) {
      throw new Error("Failed to generate CSR");
    }

    // Encrypt the private key
    logger.info("Encrypting private key");
    const encryptedKey = await encryptPrivateKey(privateKey);
    logger.debug(`Encrypted private key: ${encryptedKey}`);

    if (!encryptedKey) {
      throw new Error("Failed to encrypt private key");
    }

    // Update the certificate request with the encrypted private key and CSR
    logger.info("Updating certificate request with encrypted private key and CSR");
    updateStatus(id, "csr_generated", {
      privateKey: encryptedKey,
      csr: csrPem
    });
    logger.info("CSR generated and certificate request updated successfully");
    return true;
  } catch (error) {
    logger.error(`Error generating CSR: ${(error as Error).message}`);
    await updateStatus(id, "csr_error", { error_message: (error as Error).message });
    throw new Error(`Failed to generate CSR: ${(error as Error).message}`);
  }
}

export async function signCertificate(id: string) {
  // This function should implement the logic to sign the certificate using Sectigo API
  try {
    const request = await getRequest(id);
    if (!request) {
      throw new Error("Certificate request not found");
    }

    const sectigoClient = new SectigoCA(
      process.env.SECTIGO_API_BASE_URL || "https://example.com",
      process.env.SECTIGO_CLIENT_ID || "your_client_id",
      process.env.SECTIGO_CLIENT_SECRET || "your_client_secret",
      process.env.SECTIGO_TOKEN_ENDPOINT || "https://example.com/token"
    );

    const csrPem = request.csr;
    if (!csrPem) {
      throw new Error("CSR not found in the request");
    }

    const sectigoId = request.sectigoId ? request.sectigoId : null;
    if (sectigoId) {
      logger.info(`Certificate request ${id} already has Sectigo ID ${sectigoId}, Start renewal process`);
    }

    logger.info("Signing certificate with Sectigo");
    const certId = await sectigoClient.signCertificate(csrPem, sectigoId);
    logger.info("Certificate signing request sent to Sectigo");

    // Update the request with the signed certificate
    logger.info(`Updating certificate request ${id} with Sectigo ID ${certId}`);
    await updateStatus(id, "sectigo_sent", { sectigoId: certId });
    logger.info(`Certificate request ${id} updated with Sectigo ID ${certId}`);
    return certId;
  } catch (error) {
    logger.error(`Error signing certificate: ${(error as Error).message}`);
    await updateStatus(id, "sectigo_error", { error_message: (error as Error).message });
    throw new Error(`Failed to sign certificate: ${(error as Error).message}`);
  }
}

export async function getSignStatus(id: string) {
  try {
    const request = await getRequest(id);
    if (!request) {
      throw new Error("Certificate request not found");
    }

    if (!request.sectigoId) {
      throw new Error("Certificate request has not been sent to Sectigo or does not have a valid Sectigo ID");
    }

    const sectigoClient = new SectigoCA(
      process.env.SECTIGO_API_BASE_URL || "https://example.com",
      process.env.SECTIGO_CLIENT_ID || "your_client_id",
      process.env.SECTIGO_CLIENT_SECRET || "your_client_secret",
      process.env.SECTIGO_TOKEN_ENDPOINT || "https://example.com/token"
    );

    const status = await sectigoClient.checkStatus(request.sectigoId);
    logger.info(`Certificate request ${id} status checked: ${status}`);
    if (status && request.status !== "sectigo_signed") {
      logger.info(`Updating certificate request ${id} status to sectigo_signed`);
      // Update the request status to sectigo_signed
      await updateStatus(id, "sectigo_signed");
      logger.info(`Certificate request ${id} updated to sectigo_signed`);
    } else {
      logger.warn(`Certificate request ${id} is not signed yet, current status: ${status}`);
    }
    return status;
  } catch (error) {
    logger.error(`Error checking sign status: ${(error as Error).message}`);
    await updateStatus(id, "sectigo_error", { error_message: (error as Error).message });
    throw new Error(`Failed to check sign status: ${(error as Error).message}`);
  }
}

export async function downloadCertificate(id: string) {
  try {
    const request = await getRequest(id);
    if (!request) {
      throw new Error("Certificate request not found");
    }

    if (request.status !== "sectigo_signed") {
      throw new Error("Certificate request is not signed yet");
    }

    const sectigoClient = new SectigoCA(
      process.env.SECTIGO_API_BASE_URL || "https://example.com",
      process.env.SECTIGO_CLIENT_ID || "your_client_id",
      process.env.SECTIGO_CLIENT_SECRET || "your_client_secret",
      process.env.SECTIGO_TOKEN_ENDPOINT || "https://example.com/token"
    );

    const certificate = await sectigoClient.getCertificate(request.sectigoId);
    logger.info(`Certificate for request ${id} downloaded successfully`);

    await updateStatus(id, "certificate_ready", { certificate: certificate });
    logger.info(`Certificate request ${id} updated with downloaded certificate`);
    return certificate;
  }
  catch (error) {
    logger.error(`Error downloading certificate: ${(error as Error).message}`);
    await updateStatus(id, "sectigo_error", { error_message: (error as Error).message });
    throw new Error(`Failed to download certificate: ${(error as Error).message}`);
  }
}

export async function renewCertificate(id: string, csrPem: string, sectigoId: string) {
  try {
    logger.info(`Renewing certificate for request ${id}`);
    const sectigoClient = new SectigoCA(
      process.env.SECTIGO_API_BASE_URL || "https://example.com",
      process.env.SECTIGO_CLIENT_ID || "your_client_id",
      process.env.SECTIGO_CLIENT_SECRET || "your_client_secret",
      process.env.SECTIGO_TOKEN_ENDPOINT || "https://example.com/token"
    );

    const newCertId = await sectigoClient.renewCertificate(csrPem, sectigoId);
    logger.info(`Certificate renewal request sent to Sectigo with ID: ${newCertId}`);

    // Update the request with the new Sectigo ID
    await updateStatus(id, "sectigo_renewed", { sectigoId: newCertId });
    logger.info(`Certificate request ${id} updated with new Sectigo ID ${newCertId}`);
    return newCertId;
  } catch (error) {
    logger.error(`Error renewing certificate: ${(error as Error).message}`);
    await updateStatus(id, "sectigo_error", { error_message: (error as Error).message });
    throw new Error(`Failed to renew certificate: ${(error as Error).message}`);
  }
}

export async function uploadToF5XC(id: string) {
  try {
    const request = await getRequest(id);
    if (!request) {
      throw new Error("Certificate request not found");
    }

    if ((request.status !== "certificate_ready" && request.status !== "f5xc_error") || !request.certificate || !request.privateKey) {
      throw new Error("Certificate is not ready to be uploaded to F5XC");
    }

    const f5Client = new F5XCClient(
      process.env.F5_API_BASE_URL || "https://f5xc.example.com",
      process.env.F5_API_KEY || "your_api_key",
      process.env.F5_NAMESPACE || "default"
    );
    const isRenew = request.f5xcUid ? true : false;
    let uid = await f5Client.uploadCertificate(request.certificate, request.privateKey, request.commonName, id, isRenew);

    if (!uid && isRenew) {
      uid = request.f5xcUid;
      logger.info(`Certificate renewal for request ${id} did not return a new UID, using existing UID: ${uid}`);
    }
    logger.info(`Certificate request ${id} uploaded to F5XC successfully`);
    // Verify the upload
    const uploadedCert = await f5Client.getCertificate(request.commonName);
    if (!uploadedCert) {
      throw new Error("Failed to verify certificate upload to F5XC");
    }

    logger.info(`Certificate for request ${id} verified in F5XC`);
    logger.debug(`Uploaded certificate: ${uploadedCert}`);

    // Update the request status to issued
    const expiryValue = typeof uploadedCert.expiry === "string" || uploadedCert.expiry instanceof Date
      ? uploadedCert.expiry
      : undefined;
    await updateStatus(id, "issued", { expiresAt: expiryValue ? new Date(expiryValue) : undefined, f5xcUid: uid });
  } catch (error) {
    logger.error(`Error uploading certificate to F5XC: ${(error as Error).message}`);
    await updateStatus(id, "f5xc_error", { error_message: (error as Error).message });
    throw new Error(`Failed to upload certificate to F5XC: ${(error as Error).message}`);
  }
}

export async function getRequests(filters: {
  status?: string;
  sort?: "asc" | "desc";
  limit?: number;
  expiresIn?: number;
}) {
  const db = await connectDB();
  const collection = db.collection<CertificateRequest>("certificates");

  logger.debug("Fetching certificate requests with filters:", filters);

  // Build the query based on the filters
  logger.debug("Building query for certificate requests");
  logger.debug(`Filters: ${JSON.stringify(filters)}`);

  const query: any = {};

  if (filters.status) {
    query.status = filters.status;
  }

  if (filters.expiresIn) {
    const limitDate = new Date();
    limitDate.setDate(limitDate.getDate() + filters.expiresIn);
    query.expiresAt = { $lte: limitDate };
  }

  const sort: any = { updatedAt: filters.sort === "asc" ? 1 : -1 };
  const limit = typeof filters.limit === "number" && filters.limit > 0 ? filters.limit : 999;
  logger.debug(`Query: ${JSON.stringify(query)}`);

  logger.info(`Fetching requests with query: ${JSON.stringify(query)} and sort: ${JSON.stringify(sort)} and limit: ${limit}`);
  return collection.find(query).sort(sort).limit(limit).toArray();
}
