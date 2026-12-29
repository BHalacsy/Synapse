import { config } from "dotenv";
import { z } from "zod";

config({ path: [".env", "../../.env"] });

const EnvSchema = z.object({
  BACKEND_WS_URL: z.url({ protocol: /^wss?$/ }),
  DATA_DIR: z.string().min(1).default("./.synapse-data"),
});

const result = EnvSchema.safeParse(process.env);

if (!result.success) {
  console.error(`Invalid node environment variables:\n${z.prettifyError(result.error)}`);
  process.exit(1);
}

export const env = result.data;
