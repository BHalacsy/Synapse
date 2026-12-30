# Synapse

Distributed agentic loop/graph runner using Pi durable for persistent agent runs.

---

## Project Context

### Tech Stack

- **Monorepo & Tooling**: pnpm workspaces, Turborepo, TypeScript, Biome (formatting & linting), Vitest (testing)
- **Backend (`apps/backend`)**:
  - **Server**: Fastify (HTTP & WebSocket routing via `@fastify/websocket`)
  - **Validation & OpenAPI**: `fastify-type-provider-zod`, `@fastify/swagger`, `@fastify/swagger-ui`
  - **Database & ORM**: PostgreSQL (`pg`), Drizzle ORM (`drizzle-orm`), Drizzle Kit (`drizzle-kit`)
  - **Bundler**: `tsup`
- **Protocol (`packages/protocol`)**:
  - Shared schemas and TypeScript types for HTTP REST and WebSocket communications using `zod`
- **Nodes (`apps/node`)**:
  - **Agent Runtime**: `@earendil-works/pi-durable`
  - **Comms**: WebSocket client (`ws`) connecting to backend
  - **Local Persistence**: SQLite (mirrored to backend PostgreSQL)
- **Frontend (`apps/frontend` - planned)**:
  - Mobile, desktop, and TUI communicating via HTTP and WS

### Backend

The middleware between the frontends and the nodes.
Communicates via HTTP and WebSockets. Mirrors node session statuses from node SQLite to local (backend) PostgreSQL.
Decides which nodes initialize a session and run jobs. Receives webhooks (e.g. GitHub issues, Discord/Slack messages) to trigger sessions.
Stores and manages agents, workflows, and general system configuration.

### Nodes

Executes sessions initialized by the backend. Runs Pi durable sessions and chosen workflows/agents.
Starts by opening a worktree for the specified repository and running a workflow end-to-end, typically ending with autoship (test, lint, format -> open PR or notify user on success).

### Protocol

Single shared package for all wire communication contracts (HTTP request/response schemas and WebSocket event unions). Used by backend, nodes, and future frontend.

### Frontend

Client interfaces for user interaction. Planned for mobile, desktop, and TUI. Connects to backend via HTTP and WebSockets.

---

## Project Structure

```
Synapse/
├── .github/
│   └── workflows/
│       └── ci.yml                   # GitHub Actions CI pipeline (lint, typecheck, build, test, Docker smoke tests)
├── apps/
│   ├── backend/                     # Backend API & WebSocket service
│   │   ├── Dockerfile               # Backend image (dev & production targets)
│   │   ├── drizzle.config.ts        # Drizzle Kit configuration for migrations & studio
│   │   ├── package.json             # Fastify, Drizzle ORM, WebSocket dependencies & scripts
│   │   ├── tsconfig.json            # Backend TypeScript configuration
│   │   ├── tsup.config.ts           # Backend tsup bundler configuration
│   │   └── src/
│   │       ├── index.ts             # Backend HTTP & WebSocket server entrypoint
│   │       └── server.ts            # Fastify server builder (routes, plugins, OpenAPI, Swagger)
│   └── node/                        # Worker node executing Pi durable sessions
│       ├── Dockerfile               # Node image with packages.txt installed (dev & production targets)
│       ├── package.json             # Pi durable, WebSocket client dependencies & scripts
│       ├── tsconfig.json            # Node TypeScript configuration
│       ├── tsup.config.ts           # Node tsup bundler configuration
│       └── src/
│           ├── index.ts             # Node daemon entrypoint connecting to backend WS
│           └── packages.txt         # Debian packages installed into the node image
├── packages/
│   └── protocol/                    # Shared communication schemas & TypeScript types
│       ├── package.json             # Protocol package configuration (Zod)
│       ├── tsconfig.json            # Protocol TypeScript configuration (composite)
│       └── src/
│           └── index.ts             # Shared Zod schemas (HTTP DTOs & WS discriminated union)
├── tests/                           # Integration and end-to-end tests
│   └── .gitkeep                     # Test directory placeholder
├── .dockerignore                    # Files excluded from the Docker build context
├── .env.example                     # Example environment variable configuration
├── .gitignore                       # Git ignore patterns for dependencies, builds, & caches
├── AGENTS.md                        # AI agent guidelines, constraints, and project rules
├── biome.json                       # Biome formatter & linter configuration
├── docker-compose.yml               # Local development stack (PostgreSQL, backend, node)
├── package.json                     # Monorepo root definition, dev tooling, and scripts
├── pnpm-lock.yaml                   # Pinned dependency lockfile
├── pnpm-workspace.yaml              # Workspace package globs & approved build scripts
├── README.md                        # Project documentation, context & structure
├── tsconfig.base.json               # Shared base TypeScript compiler options
├── tsconfig.json                    # Root TypeScript project references configuration
├── turbo.json                       # Turborepo task pipeline configuration
└── vitest.config.ts                 # Vitest test runner configuration & module aliases
```

---

## Workflows

### Development & Running

- `pnpm dev` — Start `synapse-backend` and `synapse-node` in parallel watch mode (`tsx watch`)
- `pnpm --filter synapse-backend dev` — Run only the backend in watch mode
- `pnpm --filter synapse-node dev` — Run only the node worker in watch mode
- `pnpm --filter synapse-backend start` — Run built backend (`node dist/index.js`)
- `pnpm --filter synapse-node start` — Run built node worker (`node dist/index.js`)

### Building & Type Checking

- `pnpm build` — Build `@synapse/protocol` (`tsc -b`) and bundle `apps/backend` and `apps/node` with `tsup`
- `pnpm check-types` — Run `tsc --noEmit` across all workspace packages (after `^build`)

### Formatting & Linting (Biome)

- `pnpm format` — Format all matching files in the repository (`biome format --write .`)
- `pnpm lint` — Run Biome checks per package via Turborepo and across root files & `tests/`
- `pnpm lint:fix` — Apply safe Biome lint and formatting fixes (`biome check --write .`)

### Testing (Vitest)

- `pnpm test` — Run all tests matching `tests/**/*.test.ts` once (`vitest run`)
- `pnpm test:watch` — Run Vitest in interactive watch mode

### Database (Drizzle Kit)

- `pnpm db:generate` — Generate SQL migrations into `apps/backend/drizzle/`
- `pnpm db:migrate` — Apply migrations to PostgreSQL (`DATABASE_URL` from `.env`)
- `pnpm db:studio` — Open Drizzle Studio UI

### Docker

Images build from the repository root:

- `docker build -f apps/backend/Dockerfile -t synapse-backend .` — Build the production backend image
- `docker build -f apps/node/Dockerfile -t synapse-node .` — Build the production node image

Local development stack with hot reload for `src/` changes:

- `docker compose up --build` — Start PostgreSQL, the backend (`localhost:8080`), and one node
- `docker compose down` — Stop the stack (add `-v` to also delete its data)

Debian packages listed in `apps/node/src/packages.txt` (one per line, `#` for comments) are installed into the node image at build time. Rebuild with `docker compose up --build` after changing that file or any dependencies.

### Cleanup & Pre-Push Verification

- `pnpm clean` — Remove `node_modules`, `dist`, and `.turbo` directories across the workspace
- Full verification check before pushing:

  ```bash
  pnpm format && pnpm lint && pnpm check-types && pnpm build && pnpm test
  ```

### CI/CD (GitHub Actions)

- `.github/workflows/ci.yml` runs on every push to `main` and all pull requests:
  - **Build job**: install with `--frozen-lockfile`, `pnpm lint` (Biome lint & format), `pnpm check-types`, `pnpm build`
  - **Test job**: install with `--frozen-lockfile`, `pnpm test`

[//]: # "  - **Smoke job** &#40;after both&#41;: builds Docker images for `apps/backend` and `apps/node` &#40;Dockerfiles expected at `apps/*/Dockerfile`&#41;, boots the backend container, waits for the OpenAPI spec &#40;`/docs/json`&#41;, then discovers every `GET` endpoint from the spec and probes it — any endpoint returning `5xx` fails the job &#40;endpoints with path parameters are skipped&#41;"
[//]: # "- Smoke job passes a placeholder `DATABASE_URL` for now — wire up a Postgres service container when the backend needs migrations at boot"
