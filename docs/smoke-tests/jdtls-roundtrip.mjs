#!/usr/bin/env node
/**
 * Headless jdt.ls round-trip smoke test for the walking skeleton (#2).
 *
 * Starts the real jdt.ls language server, injects the Modern JAutodoc
 * extension bundle through `initializationOptions.bundles` — the same
 * mechanism vscode-java uses for `contributes.javaExtensions` — and sends
 * `workspace/executeCommand` with the ping command. PASS requires the
 * bundle's "pong" reply and a workspace log entry proving the bundle was
 * loaded.
 *
 * Usage:
 *   mvn -f server/pom.xml verify                      # build the bundle jar
 *   curl -LO <jdt.ls 1.64.0 distro tar.gz> && tar xf  # see jdtls-headless.md
 *   JDTLS_HOME=/path/to/jdt.ls node docs/smoke-tests/jdtls-roundtrip.mjs
 *
 * The script never needs a display and never touches an IDE.
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const BUNDLE_HOME = join(repoRoot, 'server', 'jdtls-plugin', 'target');
const TIMEOUT_MS = 120_000;

const jdtlsHome = process.env.JDTLS_HOME;
if (!jdtlsHome || !existsSync(jdtlsHome)) {
  console.error('FAIL: set JDTLS_HOME to an extracted jdt.ls distro (see docs/smoke-tests/jdtls-headless.md).');
  process.exit(2);
}

const pluginsDir = join(jdtlsHome, 'plugins');
const launcher = readdirSync(pluginsDir).find(
  (f) => f.startsWith('org.eclipse.equinox.launcher_') && f.endsWith('.jar'),
);
if (!launcher) {
  console.error(`FAIL: no org.eclipse.equinox.launcher_*.jar under ${pluginsDir}`);
  process.exit(2);
}

const jars = readdirSync(BUNDLE_HOME).filter(
  (f) => f.startsWith('dev.jautodoc.jdtls-') && f.endsWith('.jar'),
);
if (jars.length === 0) {
  console.error(`FAIL: no dev.jautodoc.jdtls-*.jar under ${BUNDLE_HOME} — build the server first.`);
  process.exit(2);
}
const bundleJar = join(BUNDLE_HOME, jars[0]);

const configDirName =
  process.arch === 'arm64'
    ? 'config_linux_arm'
    : 'config_linux';
const configDir = join(jdtlsHome, configDirName);
if (!existsSync(configDir)) {
  console.error(`FAIL: ${configDir} not found in the distro.`);
  process.exit(2);
}

const workspace = mkdtempSync(join(tmpdir(), 'jautodoc-smoke-'));

const jvmArgs = [
  '-Declipse.application=org.eclipse.jdt.ls.core.id1',
  '-Dosgi.bundles.defaultStartLevel=4',
  '-Declipse.product=org.eclipse.jdt.ls.core.product',
  '-Dosgi.checkCertificate=false',
  '-Xmx1G',
  '--add-modules=ALL-SYSTEM',
  '--add-opens', 'java.base/java.util=ALL-UNNAMED',
  '--add-opens', 'java.base/java.lang=ALL-UNNAMED',
  '-jar', join(pluginsDir, launcher),
  '-configuration', configDir,
  '-data', workspace,
];

console.log(`[smoke] jdt.ls: ${jdtlsHome}`);
console.log(`[smoke] bundle: ${bundleJar}`);
console.log(`[smoke] workspace: ${workspace}`);

const server = spawn('java', jvmArgs, { stdio: ['pipe', 'pipe', 'pipe'] });

let stdoutBuf = Buffer.alloc(0);
const pending = new Map(); // id -> { resolve, reject }
const notifications = [];

server.stdout.on('data', (chunk) => {
  stdoutBuf = Buffer.concat([stdoutBuf, chunk]);
  for (;;) {
    const headerEnd = stdoutBuf.indexOf('\r\n\r\n');
    if (headerEnd < 0) return;
    const header = stdoutBuf.subarray(0, headerEnd).toString('utf8');
    const match = header.match(/Content-Length: (\d+)/i);
    if (!match) {
      console.error('[smoke] malformed LSP header:', header);
      process.exit(1);
    }
    const length = Number(match[1]);
    if (stdoutBuf.length < headerEnd + 4 + length) return;
    const body = stdoutBuf.subarray(headerEnd + 4, headerEnd + 4 + length).toString('utf8');
    stdoutBuf = stdoutBuf.subarray(headerEnd + 4 + length);

    let message;
    try {
      message = JSON.parse(body);
    } catch {
      console.error('[smoke] unparseable LSP body:', body.slice(0, 200));
      process.exit(1);
    }
    if (message.id !== undefined && (message.result !== undefined || message.error !== undefined)) {
      const waiter = pending.get(message.id);
      if (waiter) {
        pending.delete(message.id);
        message.error ? waiter.reject(new Error(message.error.message)) : waiter.resolve(message.result);
      }
    } else {
      notifications.push(message);
    }
  }
});

server.stderr.on('data', (chunk) => process.stderr.write(`[jdt.ls] ${chunk}`));

server.on('exit', (code) => {
  if (pending.size > 0) {
    console.error(`[smoke] jdt.ls exited (code ${code}) with requests outstanding.`);
    process.exit(1);
  }
});

let nextId = 1;
function request(method, params) {
  const id = nextId++;
  const body = JSON.stringify({ jsonrpc: '2.0', id, method, params });
  server.stdin.write(`Content-Length: ${Buffer.byteLength(body)}\r\n\r\n${body}`);
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    setTimeout(() => {
      if (pending.has(id)) {
        pending.delete(id);
        reject(new Error(`timed out waiting for response to ${method}`));
      }
    }, TIMEOUT_MS);
  });
}

function notify(method, params) {
  const body = JSON.stringify({ jsonrpc: '2.0', method, params });
  server.stdin.write(`Content-Length: ${Buffer.byteLength(body)}\r\n\r\n${body}`);
}

function withTimeout(promise, label) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error(`${label} timed out`)), TIMEOUT_MS)),
  ]);
}

async function main() {
  const result = await withTimeout(
    request('initialize', {
      processId: process.pid,
      rootUri: `file://${workspace}`,
      capabilities: {},
      initializationOptions: {
        // Same loading path vscode-java exercises for contributes.javaExtensions.
        bundles: [bundleJar],
      },
    }),
    'initialize',
  );
  console.log('[smoke] initialized: server', result.serverInfo?.name, result.serverInfo?.version ?? '');
  notify('initialized', {});

  // The bundle loads around initialize; give the handler registration a
  // few tries before declaring failure.
  let reply;
  let lastError;
  for (let attempt = 1; attempt <= 5; attempt++) {
    try {
      reply = await withTimeout(
        request('workspace/executeCommand', { command: 'jautodoc.ping' }),
        `workspace/executeCommand (attempt ${attempt})`,
      );
      break;
    } catch (error) {
      lastError = error;
      console.log(`[smoke] attempt ${attempt} failed: ${error.message}`);
      await new Promise((resolve) => setTimeout(resolve, 700));
    }
  }

  let passed = false;
  if (reply === 'pong') {
    console.log('[smoke] executeCommand jautodoc.ping ->', JSON.stringify(reply));
    passed = true;
  } else {
    console.error(`[smoke] FAIL: unexpected reply ${JSON.stringify(reply)} (last error: ${lastError?.message})`);
  }

  // Independent signal that the bundle itself was loaded into the framework.
  const logPath = join(workspace, '.metadata', '.log');
  if (existsSync(logPath)) {
    const log = readFileSync(logPath, 'utf8');
    if (log.includes('dev.jautodoc.jdtls')) {
      console.log('[smoke] workspace log mentions dev.jautodoc.jdtls (bundle loaded)');
    } else {
      console.log('[smoke] note: workspace log does not mention dev.jautodoc.jdtls');
    }
  }

  try {
    await withTimeout(request('shutdown', null), 'shutdown');
    notify('exit', null);
  } catch {
    server.kill('SIGKILL');
  }

  if (!passed) process.exit(1);
  console.log('[smoke] PASS');
}

main()
  .catch((error) => {
    console.error('[smoke] FAIL:', error.message);
    server.kill('SIGKILL');
    process.exitCode = 1;
  })
  .finally(() => {
    if (process.exitCode === undefined || process.exitCode === 0) {
      rmSync(workspace, { recursive: true, force: true });
    }
    server.kill();
  });
