import net from 'node:net';
import path from 'node:path';
import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

export const NODE24_DIR = 'D:\\nvm\\v24.14.0';

export function buildChildEnv(overrides = {}) {
  const existingPath = process.env.PATH || process.env.Path || '';
  return {
    ...process.env,
    PATH: `${NODE24_DIR};${existingPath}`,
    ...overrides,
  };
}

export function getFreePort(host = '127.0.0.1') {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on('error', reject);
    server.listen(0, host, () => {
      const addr = server.address();
      if (!addr || typeof addr === 'string') {
        server.close(() => reject(new Error('Failed to allocate TCP port')));
        return;
      }
      const { port } = addr;
      server.close((closeErr) => {
        if (closeErr) reject(closeErr);
        else resolve(port);
      });
    });
  });
}

export async function killProcessTree(child) {
  if (!child || !child.pid) return;
  if (child.exitCode !== null || child.signalCode !== null) return;

  if (process.platform === 'win32') {
    try {
      await execFileAsync('taskkill.exe', ['/PID', String(child.pid), '/T', '/F'], {
        windowsHide: true,
        timeout: 10000,
      });
    } catch {
      // Ignore if process already exited between check and taskkill
    }
  } else {
    try {
      child.kill('SIGTERM');
    } catch {
      // Ignore
    }
  }
}

export async function waitForHttpReady(url, { timeoutMs = 25000, intervalMs = 250, child = null, getLogs = null } = {}) {
  const deadline = Date.now() + timeoutMs;
  let lastError = null;

  while (Date.now() < deadline) {
    if (child && child.exitCode !== null) {
      const logs = getLogs ? getLogs() : '';
      throw new Error(`Server process exited prematurely with code ${child.exitCode}.\n${logs}`);
    }

    try {
      const res = await fetch(url, { redirect: 'manual' });
      if (res.status >= 200 && res.status < 500) {
        return;
      }
      lastError = new Error(`HTTP ${res.status} from ${url}`);
    } catch (err) {
      lastError = err;
    }

    await new Promise((r) => setTimeout(r, intervalMs));
  }

  const logs = getLogs ? getLogs() : '';
  throw new Error(`Timed out waiting for server at ${url} (${lastError?.message || 'unknown error'}).\n${logs}`);
}

function attachLogBuffer(child, maxChars = 8000) {
  let buffer = '';
  const append = (chunk) => {
    buffer += chunk.toString('utf8');
    if (buffer.length > maxChars) {
      buffer = buffer.slice(buffer.length - maxChars);
    }
  };
  child.stdout?.on('data', append);
  child.stderr?.on('data', append);
  return () => buffer.trim();
}

export async function startTargetServer({ targetDir, serveMode = 'dev', envOverrides = {}, timeoutMs = 30000 }) {
  const port = await getFreePort('127.0.0.1');
  const scriptName = serveMode === 'preview' ? 'preview' : 'dev';
  const args = [
    '/d',
    '/s',
    '/c',
    'npm.cmd',
    'run',
    scriptName,
    '--',
    '--host',
    '127.0.0.1',
    '--port',
    String(port),
    '--strictPort',
    '--bypass-lock',
  ];

  const child = spawn('cmd.exe', args, {
    cwd: targetDir,
    env: buildChildEnv(envOverrides),
    windowsHide: true,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  const getLogs = attachLogBuffer(child);
  const url = `http://127.0.0.1:${port}`;

  try {
    await waitForHttpReady(url, { timeoutMs, child, getLogs });
  } catch (err) {
    await killProcessTree(child);
    throw err;
  }

  return {
    url,
    port,
    child,
    getLogs,
    async stop() {
      await killProcessTree(child);
    },
  };
}

export async function startSmokeServer({ suiteRoot, envOverrides = {}, timeoutMs = 15000 }) {
  const port = await getFreePort('127.0.0.1');
  const serverScript = path.join(suiteRoot, 'fixtures', 'smoke-server.mjs');
  const child = spawn(process.execPath, [serverScript, '--host', '127.0.0.1', '--port', String(port)], {
    cwd: suiteRoot,
    env: buildChildEnv(envOverrides),
    windowsHide: true,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  const getLogs = attachLogBuffer(child);
  const url = `http://127.0.0.1:${port}`;

  try {
    await waitForHttpReady(url, { timeoutMs, child, getLogs });
  } catch (err) {
    await killProcessTree(child);
    throw err;
  }

  return {
    url,
    port,
    child,
    getLogs,
    async stop() {
      await killProcessTree(child);
    },
  };
}

export function runNpmCommand(targetDir, npmArgs, envOverrides = {}) {
  return new Promise((resolve) => {
    const child = spawn('cmd.exe', ['/d', '/s', '/c', 'npm.cmd', ...npmArgs], {
      cwd: targetDir,
      env: buildChildEnv(envOverrides),
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d) => {
      stdout += d.toString('utf8');
    });
    child.stderr.on('data', (d) => {
      stderr += d.toString('utf8');
    });
    child.on('close', (code) => {
      resolve({ code: code ?? 1, stdout, stderr });
    });
    child.on('error', (err) => {
      resolve({ code: 1, stdout, stderr: `${stderr}\n${err.message}` });
    });
  });
}

export async function runGit(targetDir, gitArgs) {
  const { stdout, stderr } = await execFileAsync(
    'git',
    ['-c', 'core.quotepath=false', '-C', targetDir, ...gitArgs],
    {
      encoding: 'utf8',
      windowsHide: true,
      maxBuffer: 10 * 1024 * 1024,
    },
  );
  return { stdout: stdout.trimEnd(), stderr: stderr.trimEnd() };
}
