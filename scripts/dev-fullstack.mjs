#!/usr/bin/env node
/**
 * Cross-repo Local Full-Stack Orchestrator (Polyrepo-safe)
 *
 * Starts PostgreSQL, RabbitMQ, and the Spring Boot backend via Docker Compose
 * from the sibling backend repository (resolved via BACKEND_REPO_DIR or relative
 * ../app / ../supply_chain_and_vendor_management_system), waits until Flyway
 * migrations, seed users, and /actuator/health are UP, and then launches Vite.
 */

import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uiRoot = path.resolve(__dirname, "..");

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = value;
    }
  }
}

loadEnvFile(path.join(uiRoot, ".env.local"));
loadEnvFile(path.join(uiRoot, ".env"));
loadEnvFile(path.join(uiRoot, ".env.development"));

const args = new Set(process.argv.slice(2));
const isStop = args.has("--stop");
const isStatus = args.has("--status");
const skipBuild = args.has("--skip-build");

function resolveBackendDir() {
  const candidates = [];
  if (process.env.BACKEND_REPO_DIR) {
    candidates.push(path.resolve(uiRoot, process.env.BACKEND_REPO_DIR));
  }
  candidates.push(path.resolve(uiRoot, "..", "app"));
  candidates.push(path.resolve(uiRoot, "..", "supply_chain_and_vendor_management_system"));

  for (const candidate of candidates) {
    if (fs.existsSync(path.join(candidate, "docker-compose.yml"))) {
      return candidate;
    }
  }

  console.error("\n[Full-Stack] Backend repository not found (missing docker-compose.yml).");
  console.error("[Full-Stack] Checked relative paths:", candidates.join(", "));
  console.error(
    "[Full-Stack] Clone the backend repo (https://github.com/SyncopeSDBIS/supply_chain_and_vendor_management_system) as a sibling folder or set BACKEND_REPO_DIR in .env.local.\n"
  );
  process.exit(1);
}

function checkDockerDaemon() {
  const res = spawnSync("docker", ["info"], { stdio: "ignore" });
  if (res.status !== 0) {
    console.error("\n[Full-Stack] Docker daemon is not running.");
    console.error(
      "[Full-Stack] Start Docker Desktop (or the Docker service) and try again.\n"
    );
    process.exit(1);
  }
}

function runDockerCompose(backendDir, composeArgs, extraEnv = {}) {
  const res = spawnSync("docker", ["compose", ...composeArgs], {
    cwd: backendDir,
    stdio: "inherit",
    env: {
      ...process.env,
      ...extraEnv,
    },
  });
  if (res.status !== 0) {
    process.exit(res.status ?? 1);
  }
}

async function probeBackendHealth(healthUrl) {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const response = await fetch(healthUrl, { signal: controller.signal });
    clearTimeout(timer);
    const body = await response.json().catch(() => null);
    return {
      up: response.ok && body?.status === "UP",
      httpStatus: response.status,
      bodyStatus: body?.status ?? null,
    };
  } catch {
    return { up: false, httpStatus: null, bodyStatus: null };
  }
}

async function isBackendHealthy(healthUrl) {
  const probe = await probeBackendHealth(healthUrl);
  return probe.up;
}

async function waitForBackendReady(healthUrl, backendDir, timeoutMs = 240_000) {
  const start = Date.now();
  let attempt = 0;

  console.log(
    `[Full-Stack] Waiting for DB (PostgreSQL + Flyway seed) + RabbitMQ + Backend (${healthUrl})...`
  );

  while (Date.now() - start < timeoutMs) {
    const probe = await probeBackendHealth(healthUrl);
    if (probe.up) {
      const elapsedSec = ((Date.now() - start) / 1000).toFixed(1);
      console.log(`[Full-Stack] Backend and database are HEALTHY (${elapsedSec}s).`);
      return;
    }

    attempt += 1;
    if (attempt % 5 === 0) {
      const elapsedSec = Math.round((Date.now() - start) / 1000);
      const healthDetail = probe.httpStatus
        ? ` — HTTP ${probe.httpStatus} (status=${probe.bodyStatus ?? "unknown"})`
        : "";
      console.log(`[Full-Stack] Still initializing... (${elapsedSec}s elapsed${healthDetail})`);

      const ps = spawnSync("docker", ["compose", "ps", "--format", "{{.Service}}:{{.State}} ({{.Health}})"], {
        cwd: backendDir,
        encoding: "utf8",
      });
      if (ps.status === 0 && ps.stdout.includes("app:exited")) {
        console.error(
          "[Full-Stack] Backend container (app) exited unexpectedly. Recent logs:"
        );
        spawnSync("docker", ["compose", "logs", "--tail", "40", "app"], {
          cwd: backendDir,
          stdio: "inherit",
        });
        process.exit(1);
      }
      if (ps.status === 0 && ps.stdout.includes("app:running (unhealthy)")) {
        console.error(
          "[Full-Stack] Backend container (app) is UNHEALTHY. Recent logs:"
        );
        spawnSync("docker", ["compose", "logs", "--tail", "40", "app"], {
          cwd: backendDir,
          stdio: "inherit",
        });
        process.exit(1);
      }
    }

    await new Promise((resolve) => setTimeout(resolve, 2000));
  }

  console.error(`[Full-Stack] Timeout (${timeoutMs / 1000}s) waiting for ${healthUrl}.`);
  console.error("[Full-Stack] Inspect logs with: docker compose logs -f app");
  process.exit(1);
}

function startVite() {
  const viteBin = path.join(uiRoot, "node_modules", "vite", "bin", "vite.js");
  if (!fs.existsSync(viteBin)) {
    console.error('[Full-Stack] node_modules is missing. Run "npm install" first.');
    process.exit(1);
  }

  const devPort = process.env.VITE_DEV_PORT || "5173";
  console.log(`\n[Full-Stack] Starting Vite Frontend at http://localhost:${devPort} ...\n`);

  const child = spawn(process.execPath, [viteBin], {
    cwd: uiRoot,
    stdio: "inherit",
    env: process.env,
  });

  const forwardSignal = (signal) => {
    if (!child.killed) {
      child.kill(signal);
    }
  };

  process.on("SIGINT", () => forwardSignal("SIGINT"));
  process.on("SIGTERM", () => forwardSignal("SIGTERM"));

  child.on("exit", (code) => {
    process.exit(code ?? 0);
  });
}

async function main() {
  const backendDir = resolveBackendDir();
  const apiTarget = (process.env.VITE_API_PROXY_TARGET || "http://localhost:8080").replace(
    /\/$/,
    ""
  );
  const healthUrl = `${apiTarget}/actuator/health`;

  if (isStop) {
    checkDockerDaemon();
    console.log(
      `[Full-Stack] Stopping backend services (PostgreSQL, RabbitMQ, App) in ${backendDir}...`
    );
    runDockerCompose(backendDir, ["down"]);
    console.log("[Full-Stack] All backend containers have been stopped.");
    return;
  }

  if (isStatus) {
    checkDockerDaemon();
    runDockerCompose(backendDir, ["ps"]);
    const healthy = await isBackendHealthy(healthUrl);
    console.log(`[Full-Stack] Backend health (${healthUrl}): ${healthy ? "UP" : "DOWN"}`);
    return;
  }

  const alreadyHealthy = await isBackendHealthy(healthUrl);
  if (alreadyHealthy) {
    console.log(
      `[Full-Stack] Backend is already responding at ${healthUrl} (UP). Reusing active instance.`
    );
  } else {
    checkDockerDaemon();
    console.log(`[Full-Stack] Orchestrating backend from sibling repository: ${backendDir}`);
    const composeArgs = skipBuild
      ? ["up", "-d", "postgres", "rabbitmq", "app"]
      : ["up", "-d", "--build", "postgres", "rabbitmq", "app"];

    runDockerCompose(backendDir, composeArgs, {
      SECURITY_SEED_DEFAULT_USERS: process.env.SECURITY_SEED_DEFAULT_USERS || "true",
      CORS_ALLOWED_ORIGIN_PATTERNS:
        process.env.CORS_ALLOWED_ORIGIN_PATTERNS ||
        "http://localhost:[*],http://127.0.0.1:[*],https://*.supplychain.ro",
    });

    await waitForBackendReady(healthUrl, backendDir);
  }

  startVite();
}

main().catch((err) => {
  console.error("[Full-Stack] Fatal error:", err);
  process.exit(1);
});
