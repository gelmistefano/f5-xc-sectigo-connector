import fastify from "fastify";
import certificatesRoutes from "./routes/certificates.js";
import * as dotenv from "dotenv";

dotenv.config();

const app = fastify({
  logger: {
    level: process.env.LOG_LEVEL || "info",
    transport: {
      target: "pino-pretty",
      options: {
        colorize: true,
        translateTime: "HH:MM:ss",
        ignore: "pid,hostname"
      }
    }
  },
  ignoreTrailingSlash: true
});

app.register(certificatesRoutes, {
  prefix: '/certificates',
});

const start = async () => {
  try {
    await app.listen({ port: 3000, host: "0.0.0.0" });
    app.log.info("Server running on port 3000");
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
};

start();
