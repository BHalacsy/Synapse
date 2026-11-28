import fastifySwagger from "@fastify/swagger";
import fastifySwaggerUi from "@fastify/swagger-ui";
import fastifyWebsocket from "@fastify/websocket";
import { HealthResponseSchema } from "@synapse/protocol";
import Fastify from "fastify";
import {
  jsonSchemaTransform,
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from "fastify-type-provider-zod";

export async function buildServer() {
  const server = Fastify({
    logger: true,
  }).withTypeProvider<ZodTypeProvider>();

  server.setValidatorCompiler(validatorCompiler);
  server.setSerializerCompiler(serializerCompiler);

  await server.register(fastifySwagger, {
    openapi: {
      info: {
        title: "Synapse Backend API",
        description: "Distributed agentic loop/graph runner API",
        version: "0.1.0",
      },
    },
    transform: jsonSchemaTransform,
  });

  await server.register(fastifySwaggerUi, {
    routePrefix: "/docs",
  });

  await server.register(fastifyWebsocket);

  server.get(
    "/health",
    {
      schema: {
        tags: ["System"],
        summary: "Health Check",
        response: {
          200: HealthResponseSchema,
        },
      },
    },
    async () => {
      return {
        status: "ok" as const,
        uptime: process.uptime(),
        timestamp: new Date().toISOString(),
      };
    },
  );

  return server;
}
