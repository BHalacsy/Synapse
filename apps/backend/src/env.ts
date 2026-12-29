import { config } from "dotenv";
import { z } from "zod";

config({ path: [".env", "../../.env"] });

const EnvSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(8080),
  HOST: z.string().min(1).default("0.0.0.0"),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
});

const result = EnvSchema.safeParse(process.env);

if (!result.success) {
  console.error(`Invalid backend environment variables:\n${z.prettifyError(result.error)}`);
  process.exit(1);
}

export const env = result.data;
