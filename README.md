# 🚀 Change Me To Service Name

> **Replace all placeholders** like the package name, service title, and repository URL as you set this up.

A production-ready Node.js + TypeScript REST service using **Express**, **TSOA** (OpenAPI-first), and **TypeORM** configured for **Cloud Spanner** (via emulator for local dev). It includes codegen for routes/specs, opinionated linting/formatting, test setup (unit + integration), Docker Compose for fully local dev, and nice developer ergonomics (nodemon, husky, lint-staged).

---

## Table of Contents

- [Overview](#overview)
- [Tech Stack](#tech-stack)
- [Local Quick Start (Docker)](#local-quick-start-docker)
- [Environment Variables](#environment-variables)
- [Scripts & Common Tasks](#scripts--common-tasks)
- [OpenAPI / API Docs](#openapi--api-docs)
- [Database: Spanner (Emulator) & Migrations](#database-spanner-emulator--migrations)
- [Testing](#testing)
- [Project Structure](#project-structure)
- [Development Workflow Tips](#development-workflow-tips)
- [Troubleshooting](#troubleshooting)
- [Conventions & Notes](#conventions--notes)
- [License](#license)

---

## Overview

This service exposes REST endpoints documented via **OpenAPI 3** and generated with **TSOA**. The runtime is **Express**; persistence uses **TypeORM** targeting **Google Cloud Spanner** (emulator for local development). Specs and routes are generated from controllers at build time.

Key highlights:

- OpenAPI-first development with **TSOA** (`tsoa spec-and-routes`).
- **Express** app wired with request context, JSON parsing, and a centralized error handler.
- **TypeORM** integration pointing at **Spanner** with explicit migrations.
- **Docker Compose** to spin up the Spanner emulator + DB bootstrap + the service.
- **Fast feedback**: `nodemon` + hot-regenerated specs, ESLint, Prettier, circular-dependency checks, Husky pre-commit hooks.

---

## Tech Stack

- **Runtime**: Node.js (see `.nvmrc`, currently `v22.18.0`) + TypeScript
- **HTTP**: Express 5
- **OpenAPI**: TSOA + swagger-ui-express
- **ORM**: TypeORM (`spanner` driver)
- **DB (local)**: Cloud Spanner Emulator (gRPC: `9010`, Admin HTTP: `9020`)
- **Testing**: Jest + ts-jest (unit & integration)
- **Tooling**: ESLint, Prettier, Husky, lint-staged, Madge (circular deps)

---

## Local Quick Start (Docker)

This is the **easiest** way to run everything locally (service + emulator + DB bootstrap).

```bash
# 0) Ensure Docker is running
# 1) Copy env template and adjust as needed
cp .env.template .env || true
# Edit .env.local (or .env) to your needs

# 2) Build & start all services
docker compose up --build

# 3) Service is now available at
#    http://localhost:{3000 or port you provided in .env}
#    Docs UI: /.well-known/spec
#    Raw OpenAPI: /.well-known/openapi.yaml

# 4) Stop
docker compose down
```

What Compose does:

- Starts **Spanner emulator** (`9010` gRPC, `9020` Admin HTTP)
- Runs **db-init** job to create the instance & database
- Starts the **service** (`3000`) with `SPANNER_EMULATOR_HOST=database:9010`

---

## Environment Variables

The most relevant envs (see `.env`):

| Variable                | Required  | Default          | Notes                                                                                                  |
| ----------------------- | :-------: | ---------------- | ------------------------------------------------------------------------------------------------------ |
| `NODE_ENV`              |     ✕     | `development`    | `development`, `test`, or `production`                                                                 |
| `PORT`                  |     ✕     | `3000`           | HTTP port for the service                                                                              |
| `OPERATING_TIMEZONE`    |     ✕     | `Europe/London`  | For logs/time handling                                                                                 |
| `GCP_PROJECT`           |     ✕     | –                | Used by some GCP libraries if running against real GCP                                                 |
| `DB_PROJECT_ID`         |     ✓     | –                | Spanner project ID                                                                                     |
| `DB_INSTANCE_ID`        |     ✓     | –                | Spanner instance ID                                                                                    |
| `DB_ID`                 |     ✓     | –                | Spanner database ID                                                                                    |
| `SPANNER_EMULATOR_HOST` | ✓ (local) | `localhost:9010` | Critical to point **TypeORM/Spanner** client to the emulator locally. In Docker it is `database:9010`. |

> **Tip**: In Docker, these are set via `docker-compose.yml`. When running locally, set them in your shell or `.env`.

---

## Scripts & Common Tasks

All scripts are in `package.json`.

### Development

```bash
yarn start:dev           # nodemon + regenerate TSOA routes/specs on change
yarn build               # generate specs/routes + compile TS
yarn start               # run built server from dist/
```

### Codegen & Formatting

```bash
yarn generate-specs      # TSOA spec-and-routes + prettier on generated files
yarn format              # Prettier across repo
yarn lint                # ESLint
yarn lint:fix            # ESLint --fix
yarn check-circular-dep  # Madge circular dependency check
```

### Database (TypeORM + Spanner)

```bash
yarn db:bootstrap        # Ensure migrations infra (emulator) via script
yarn db:create           # Create a new migration file (edit it!)
yarn db:apply            # Run pending migrations
```

### Types from external services

```bash
yarn types:some-external-service \
  --repo=<external-service-repo-url> \
  --filePath=<file-path-to-spec-file> \
  --outputName=<output-file-name> \
  --namespace=<namespace-for-dts-file>
```

### Tests

```bash
yarn test                # Unit tests (TZ=Europe/London)
yarn test:integration    # Integration tests (NODE_ENV=test, TZ=Europe/London)
```

> **Note**: Integration config expects setup/teardown at `integration-tests/global/{setup,teardown}.ts` and tests under `./integration-test` (or `integration-tests`). Align folder names as needed.

---

## OpenAPI / API Docs

**TSOA** generates the spec and routes from controller decorators. After `yarn build` or `yarn generate-specs`:

- **Docs UI**: `GET /.well-known/spec`
- **Raw OpenAPI YAML**: `GET /.well-known/openapi.yaml`

These are served by `swagger-ui-express` and the Express app in `core/express-setup.ts`.

TSOA base config (`tsoa.json`) includes server entries for Same origin, Local, Staging, and Production. Update titles/descriptions in the spec `info` block.

---

## Database: Spanner (Emulator) & Migrations

- The **Spanner emulator** is started by Docker (or manually via `docker run`).
- The **db-init** step creates the **instance** and **database** once the emulator is up.
- The application calls `ensureTypeormMigrationsInfra` on boot to make sure migration metadata exists.
- TypeORM is configured with:
  - `migrationsRun: true` (run pending migrations on startup)
  - `synchronize: false` (never enable in prod)
  - `migrationsTransactionMode: 'none'` (Spanner constraints)

**Creating Migrations**

```bash
yarn db:create
# -> edit the generated file in src/database/migrations/*
yarn db:apply
```

> Ensure the emulator is reachable (`SPANNER_EMULATOR_HOST`) and the `DB_*` IDs match what `db-init` created.

---

## Testing

- **Unit** tests run with `jest` + `ts-jest`, targeting files under `src/**` (excluding generated code and `dist/`).
- **Integration** tests can spin up dependencies and typically target `./integration-test/**` with dedicated global setup/teardown.

```bash
yarn test                # unit only
yarn test:integration    # integration
```

Jest is configured to use `Europe/London` TZ for deterministic date/time behavior.

---

## Project Structure

> A representative structure (omit files that don’t exist yet):

```
.
├── src/
│   ├── index.ts                   # app entrypoint
│   ├── core/
│   │   ├── express-setup.ts       # Express app wiring + Swagger
│   │   ├── rest-service-setup.ts  # HTTP server lifecycle
│   │   └── index.ts               # AppConfig + defaults
│   ├── common/
│   │   └── utilities/             # logger, ensureTypeormMigrationsInfra, etc.
│   │   └── types/                 # common types used all around the app
│   ├── controllers/               # TSOA controllers (annotated)
│   ├── middlewares/
│   │   ├── request.middleware.ts
│   │   └── error-handler.middleware.ts
│   ├── database/
│   │   ├── config.ts              # TypeORM DataSourceOptions
│   │   ├── index.ts               # Defaults
│   │   ├── initialization.ts      # DataSource init
│   │   └── migrations/            # TypeORM migrations
│   │   └── entities/              # DB Schemas/Entities
│   └── __generated__/             # TSOA routes (do not edit)
│
├── spec/
│   └── swagger.yaml               # Generated OpenAPI spec
│
├── integration-test(s)/           # Integration tests (adjust folder name)
│   └── global/{setup,teardown}.ts
│
├── Dockerfile
├── docker-compose.yml
├── tsoa.json
├── jest.unit.config.ts
├── jest.integration.config.ts
├── .nvmrc                         # Node version (v22.18.0)
├── .env                           # local defaults
└── package.json
```

---

## Development Workflow Tips

- **Generate first**: If you see `Cannot find module 'src/__generated__/routes'`, run `yarn generate-specs`.
- **Nodemon ignores generated routes** to avoid loops; controllers drive codegen.
- **Pre-commit hooks** (Husky + lint-staged) will lint, format, and check circular deps for changed TS/TSX files.
- Prefer **DTOs via TSOA** decorators to keep your schema + docs in sync.
- Keep `synchronize=false` and rely on **migrations** for schema changes.

---

## Troubleshooting

**Service doesn’t start / healthcheck fails**

- Confirm the service logs `Rest service running on port 3000`.
- Verify the health endpoint exists (route `/.well-known/health-check`).

**Spanner emulator connection refused**

- Is the emulator running? `docker ps` should show it.
- Are you using `SPANNER_EMULATOR_HOST=localhost:9010` (local) or `database:9010` (Docker network)?
- Ensure `DB_PROJECT_ID`, `DB_INSTANCE_ID`, `DB_ID` match the `db-init` values.

**OpenAPI doc shows empty routes**

- Did you annotate controllers?
- Run `yarn generate-specs` (or `yarn build`), then refresh `/.well-known/spec`.

**Integration tests cannot find setup/teardown**

- Align the folder name (`integration-test` vs `integration-tests`) with `jest.integration.config.ts` and `package.json`.

**Circular dependency warnings**

- Run `yarn check-circular-dep` and refactor imports to break cycles.

---

## Conventions & Notes

- **Ports**: App `3000`, Spanner `9010` (gRPC) and `9020` (Admin HTTP)
- **Docs**: `/.well-known/spec` (UI) and `/.well-known/openapi.yaml` (raw)
- **Health**: `/.well-known/health-check` (implement in a controller or middleware)
- Update **tsoa.json** `info.title` & `description` and server URLs for your environments.
- Set the package name from `"change-me-to-service-name"` to your service name.

---

## License

MIT ©
