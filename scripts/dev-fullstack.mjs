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

  console.error("\n[Full-Stack] Nu s-a gasit repository-ul de backend (docker-compose.yml).");
  console.error("[Full-Stack] Cai relative verificate:", candidates.join(", "));
  console.error(
    "[Full-Stack] Seteaza BACKEND_REPO_DIR (ex: BACKEND_REPO_DIR=../app) in .env.local sau in mediul de sistem.\n"
  );
  process.exit(1);
}

function checkDockerDaemon() {
  const res = spawnSync("docker", ["info"], { stdio: "ignore" });
  if (res.status !== 0) {
    console.error("\n[Full-Stack] Docker daemon nu ruleaza.");
    console.error(
      "[Full-Stack] Porneste Docker Desktop (sau serviciul Docker) si incearca din nou.\n"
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
    `[Full-Stack] Asteptare DB (PostgreSQL + Flyway seed) + RabbitMQ + Backend (${healthUrl})...`
  );

  while (Date.now() - start < timeoutMs) {
    const probe = await probeBackendHealth(healthUrl);
    if (probe.up) {
      const elapsedSec = ((Date.now() - start) / 1000).toFixed(1);
      console.log(`[Full-Stack] Backend si baza de date sunt HEALTHY (${elapsedSec}s).`);
      return;
    }

    attempt += 1;
    if (attempt % 5 === 0) {
      const elapsedSec = Math.round((Date.now() - start) / 1000);
      const healthDetail = probe.httpStatus
        ? ` — HTTP ${probe.httpStatus} (status=${probe.bodyStatus ?? "unknown"})`
        : "";
      console.log(`[Full-Stack] Inca se initializeaza... (${elapsedSec}s scurse${healthDetail})`);

      const ps = spawnSync("docker", ["compose", "ps", "--format", "{{.Service}}:{{.State}} ({{.Health}})"], {
        cwd: backendDir,
        encoding: "utf8",
      });
      if (ps.status === 0 && ps.stdout.includes("app:exited")) {
        console.error(
          "[Full-Stack] Containerul backend (app) s-a oprit neasteptat. Ultimele log-uri:"
        );
        spawnSync("docker", ["compose", "logs", "--tail", "40", "app"], {
          cwd: backendDir,
          stdio: "inherit",
        });
        process.exit(1);
      }
      if (ps.status === 0 && ps.stdout.includes("app:running (unhealthy)")) {
        console.error(
          "[Full-Stack] Containerul backend (app) este UNHEALTHY. Ultimele log-uri:"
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

  console.error(`[Full-Stack] Timeout (${timeoutMs / 1000}s) la asteptarea ${healthUrl}.`);
  console.error("[Full-Stack] Verifica log-urile cu: docker compose logs -f app");
  process.exit(1);
}

function startVite() {
  const viteBin = path.join(uiRoot, "node_modules", "vite", "bin", "vite.js");
  if (!fs.existsSync(viteBin)) {
    console.error('[Full-Stack] node_modules lipseste. Ruleaza "npm install" mai intai.');
    process.exit(1);
  }

  const devPort = process.env.VITE_DEV_PORT || "5173";
  console.log(`\n[Full-Stack] Pornire Frontend Vite pe http://localhost:${devPort} ...\n`);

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
      `[Full-Stack] Oprire servicii backend (PostgreSQL, RabbitMQ, App) din ${backendDir}...`
    );
    runDockerCompose(backendDir, ["down"]);
    console.log("[Full-Stack] Toate containerele au fost oprite.");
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
      `[Full-Stack] Backend-ul raspunde deja la ${healthUrl} (UP). Se reutilizeaza instanta activa.`
    );
  } else {
    checkDockerDaemon();
    console.log(`[Full-Stack] Orchestrare backend din repository-ul frate: ${backendDir}`);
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
  console.error("[Full-Stack] Eroare fatala:", err);
  process.exit(1);
});
