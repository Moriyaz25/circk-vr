const { spawn } = require("child_process");
const http = require("http");
const path = require("path");

const root = path.resolve(__dirname, "..");
const apiPort = Number(process.env.PORT || 4001);

const children = [];

main();

async function main() {
  const apiIsRunning = await checkApiHealth(apiPort);
  if (apiIsRunning) {
    console.log(`[api] Reusing existing server on http://localhost:${apiPort}`);
  } else {
    children.push(
      startProcess("api", process.execPath, [
        path.join(root, "server", "socket-server.js"),
      ]),
    );
  }

  children.push(
    startProcess("web", process.execPath, [
      require.resolve("next/dist/bin/next"),
      "dev",
      "-H",
      "0.0.0.0",
    ]),
  );
}

function startProcess(name, command, args) {
  const child = spawn(command, args, {
    cwd: root,
    env: process.env,
    stdio: ["inherit", "pipe", "pipe"],
  });

  child.stdout.on("data", (chunk) => {
    process.stdout.write(`[${name}] ${chunk}`);
  });

  child.stderr.on("data", (chunk) => {
    process.stderr.write(`[${name}] ${chunk}`);
  });

  child.on("exit", (code, signal) => {
    if (signal) return;
    if (code !== 0) {
      console.error(`[${name}] exited with code ${code}`);
      shutdown(code);
    }
  });

  return child;
}

function checkApiHealth(port) {
  return new Promise((resolve) => {
    const req = http.request(
      {
        hostname: "localhost",
        port,
        path: "/health",
        method: "GET",
        timeout: 1200,
      },
      (res) => {
        res.resume();
        resolve(res.statusCode === 200);
      },
    );

    req.on("timeout", () => {
      req.destroy();
      resolve(false);
    });
    req.on("error", () => resolve(false));
    req.end();
  });
}

function shutdown(code = 0) {
  for (const child of children) {
    if (!child.killed) child.kill();
  }
  process.exit(code);
}

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));
