import { env } from "./env.js";
import { buildServer } from "./server.js";

const server = await buildServer();
const { PORT: port, HOST: host } = env;

try {
  await server.listen({ port, host });
  console.log(`Synapse backend listening on http://${host}:${port}`);
} catch (err) {
  server.log.error(err);
  process.exit(1);
}
