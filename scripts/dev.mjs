import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const isWindows = process.platform === "win32";
const ROOT_DIR = resolve(fileURLToPath(new URL("..", import.meta.url)));
const BACKEND_DIR = join(ROOT_DIR, "backend");
const FRONTEND_DIR = join(ROOT_DIR, "frontend");
const viteBin = join(ROOT_DIR, "node_modules", "vite", "bin", "vite.js");

if (!existsSync(viteBin)) {
  console.error("Vite is not installed yet. Run `npm install` first.");
  process.exit(1);
}

function cleanEnv() {
  const env = { ...process.env };

  if (isWindows) {
    const pathKey = Object.keys(env).find((key) => key.toLowerCase() === "path");
    const pathValue = pathKey ? env[pathKey] : "";

    for (const key of Object.keys(env)) {
      if (key.toLowerCase() === "path") delete env[key];
    }

    env.Path = pathValue;
  }

  return {
    ...env,
    PORT: process.env.PORT || "5000",
    HOST: process.env.HOST || "127.0.0.1"
  };
}

function run(command, args, options = {}) {
  return new Promise((resolvePromise, rejectPromise) => {
    const child = spawn(command, args, {
      ...options,
      shell: false,
      env: cleanEnv(),
      stdio: "inherit"
    });

    child.on("error", rejectPromise);
    child.on("exit", (code) => {
      if (code === 0) resolvePromise();
      else rejectPromise(new Error(`${command} exited with code ${code}`));
    });
  });
}

console.log("Building React frontend...");
await run(process.execPath, [viteBin, "build"], { cwd: FRONTEND_DIR });

console.log("Starting Tour Planner India locally...");
const server = spawn(process.execPath, ["--no-warnings", "server.js"], {
  cwd: BACKEND_DIR,
  stdio: "inherit",
  shell: false,
  env: cleanEnv()
});

server.on("error", (error) => {
  console.error(error.message);
  process.exit(1);
});

server.on("exit", (code) => {
  process.exit(code ?? 0);
});

for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) {
  process.on(signal, () => {
    if (!server.killed) server.kill(signal);
    process.exit(0);
  });
}
