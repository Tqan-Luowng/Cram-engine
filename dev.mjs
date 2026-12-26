import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isWin = process.platform === 'win32';
const npmCmd = isWin ? 'npm.cmd' : 'npm';

const procs = [];

// Start CortexPrep FastAPI automatically if present alongside QuizMaker
const cortexDir = path.resolve(__dirname, '..', 'smart_ai_tutor', 'api');
const cortexPython = isWin
  ? path.join(cortexDir, '.venv', 'Scripts', 'python.exe')
  : path.join(cortexDir, '.venv', 'bin', 'python');

if (fs.existsSync(cortexPython)) {
  console.log('[dev] Starting CortexPrep API on http://127.0.0.1:8000 ...');
  const cortex = spawn(
    cortexPython,
    ['-m', 'uvicorn', 'app.main:app', '--host', '127.0.0.1', '--port', '8000'],
    { cwd: cortexDir, stdio: 'inherit' }
  );
  cortex.on('error', (err) => console.warn('[dev] CortexPrep failed to start:', err.message));
  procs.push(cortex);
} else {
  console.warn(`[dev] CortexPrep venv not found at ${cortexPython} — starting CramEngine only.`);
}

console.log('[dev] Starting CramEngine Backend (:3001) & Frontend (:5173) ...');
const backend = spawn(npmCmd, ['--prefix', 'backend', 'run', 'start'], {
  cwd: __dirname,
  stdio: 'inherit',
  shell: isWin,
});
procs.push(backend);

const frontend = spawn(npmCmd, ['--prefix', 'frontend', 'run', 'dev'], {
  cwd: __dirname,
  stdio: 'inherit',
  shell: isWin,
});
procs.push(frontend);

function shutdown() {
  for (const p of procs) {
    try {
      p.kill();
    } catch {
      // Ignore already-exited processes
    }
  }
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
