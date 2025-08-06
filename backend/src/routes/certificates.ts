import type { FastifyInstance } from "fastify";
import { createRequest, generateCSR, signCertificate, getRequests, getSignStatus, downloadCertificate, uploadToF5XC, renewCertificate } from "../services/certificate.service.js";
import { deleteRequest, getRequest, updateStatus } from "../db.js";
import { logger } from "../logger.js";

export default async function certificatesRoutes(fastify: FastifyInstance) {

  // POST /
  fastify.post("/", async (request, reply) => {
    try {
      const id = await createRequest(request.body);
      return reply.send({ id });
    } catch (error) {
      return reply.code(500).send({ status: "request_error", error: (error as Error).message });
    }
  });

  // PATCH /:id/csr
  fastify.patch("/:id/csr", async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      const req = await getRequest(id);
      if (!req) return reply.code(404).send({ error: "Not found" });
      if (!await generateCSR(id)) {
        throw new Error("Failed to generate CSR");
      }
      return reply.send({ status: "csr_generated" });
    } catch (error) {
      return reply.code(500).send({ status: "csr_error", error: (error as Error).message });
    }
  });

  // PATCH /:id/sign
  fastify.patch("/:id/sign", async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      const req = await getRequest(id);
      if (!req) return reply.code(404).send({ error: "Not found" });

      if (!await signCertificate(id)) {
        throw new Error("Failed to sign Certificate");
      }
      return reply.send({ status: "sectigo_sent" });
    } catch (error) {
      return reply.code(500).send({ status: "sectigo_error", error: (error as Error).message });
    }
  });

  // GET /:id/sign
  fastify.get("/:id/sign", async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      const req = await getRequest(id);
      if (!req) return reply.code(404).send({ error: "Not found" });

      const signStatus = await getSignStatus(id);
      return reply.send({ status: signStatus ? "sectigo_signed" : "waiting" });
    }
    catch (error) {
      return reply.code(500).send({ status: "sectigo_error", error: (error as Error).message });
    }
  });

  // GET /:id/certificate
  fastify.get("/:id/certificate", async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      const req = await getRequest(id);
      if (!req) return reply.code(404).send({ error: "Not found" });

      const cert = await downloadCertificate(id);
      if (!cert) {
        throw new Error("Certificate not found or not signed yet");
      }

      return reply.send({ status: "certificate_ready" });
    } catch (error) {
      return reply.code(500).send({ status: "sectigo_error", error: (error as Error).message });
    }
  });

  // PATCH /:id/upload
  fastify.patch("/:id/upload", async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      const req = await getRequest(id);
      if (!req) return reply.code(404).send({ error: "Not found" });

      if (!req.certificate || !req.privateKey) {
        throw new Error("Certificate or private key not found");
      }

      await uploadToF5XC(id);
      return reply.send({ status: "issued" });
    } catch (error) {
      return reply.code(500).send({ status: "f5xc_failed", error: (error as Error).message });
    }
  });

  // GET /:id
  fastify.get("/:id", async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      const req = await getRequest(id);
      if (!req) return reply.code(404).send({ error: "Not found" });
      return reply.send(req);
    } catch (error) {
      return reply.code(500).send({ error: (error as Error).message });
    }
  });

  // DELETE /:id
  fastify.delete("/:id", async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      const req = await getRequest(id);
      logger.debug(`Deleting certificate request with ID: ${id}`);
      logger.debug(`Request details: ${JSON.stringify(req)}`);
      if (!req) return reply.code(404).send({ error: "Not found" });

      // Here you would implement the logic to delete the certificate request
      await deleteRequest(id);

      return reply.send({ status: "deleted" });
    } catch (error) {
      return reply.code(500).send({ error: (error as Error).message });
    }
  });

  // PATCH /:id/renew
  fastify.patch("/:id/renew", async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      const req = await getRequest(id);
      if (!req) return reply.code(404).send({ error: "Not found" });

      if (!req) {
        throw new Error("Certificate request not found");
      }

      if (req.status !== "issued") {
        throw new Error("Certificate is not ready for renewal");
      }

      const csrPem = req.csr;
      if (!csrPem) {
        throw new Error("CSR not found in the request");
      }
      logger.info(`Renewing certificate with ID: ${id}`);
      updateStatus(id, "accepted", { renew: true });

      // await renewCertificate(id, req.csrPem, req.sectigoId);
      return reply.send({ status: "accepted" });
    } catch (error) {
      return reply.code(500).send({ error: (error as Error).message });
    }
  });

  // 

  // GET /
  fastify.get("/", {
    schema: {
      querystring: {
        type: "object",
        properties: {
          limit: { type: "integer" },
          status: { type: "string", enum: ["accepted", "pending", "csr_generated", "issued", "f5xc_error"] },
          sort: { type: "string", enum: ["asc", "desc"] },
          expiresIn: { type: "integer" }
        }
      }
    }
  }, async (request, reply) => {
    try {
      const filters = request.query as {
        status?: string;
        sort?: "asc" | "desc";
        limit?: number;
        expiresIn?: number;
      };
      logger.debug(`Fetching certificate requests with filters: ${JSON.stringify(filters)}`);
      if (filters.status && !["accepted", "pending", "csr_generated", "issued", "f5xc_error"].includes(filters.status)) {
        return reply.code(400).send({ error: "Invalid status filter" });
      }

      if (filters.sort && !["asc", "desc"].includes(filters.sort)) {
        return reply.code(400).send({ error: "Invalid sort order" });
      }

      if (filters.expiresIn && (typeof filters.expiresIn !== "number" || filters.expiresIn < 0)) {
        return reply.code(400).send({ error: "Invalid expiresIn filter" });
      }

      if (filters.limit && (typeof filters.limit !== "number" || filters.limit <= 0)) {
        return reply.code(400).send({ error: "Invalid limit filter" });
      }

      const requests = await getRequests(filters);
      return reply.send({ 'items': requests, 'count': requests.length, 'error': false });
    } catch (error) {
      return reply.code(500).send({ items: [], count: 0, error: true, errorMessage: (error as Error).message });
    }
  });
}
