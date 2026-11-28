import "dotenv/config";
import { buildServer } from "./server.js";

const server = await buildServer();
const port = Number(process.env.PORT) || 8080;
const host = process.env.HOST || "0.0.0.0";

try {
  await server.listen({ port, host });
  console.log(`Synapse backend listening on http://${host}:${port}`);
} catch (err) {
  server.log.error(err);
  process.exit(1);
}
