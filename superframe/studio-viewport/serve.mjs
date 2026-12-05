// studio-viewport/serve.mjs: Local Superframe Engine Viewport & Studio server.
// Binds to 127.0.0.1 only, serves the 3D viewport/editor/modeling studio, proxies canonical
// superframe/lib/formats/mesh-io.js (single source of truth), discovers all native/bld/*.bld
// kernels & shaders, and runs BuildLang kernels on demand via buildc.
// Usage: node superframe/cli/superframe.mjs studio [--port 8743]
import { createServer } from 'node:http';
import { readFileSync, readdirSync, statSync, existsSync, mkdirSync } from 'node:fs';
import { join, extname, resolve, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { tmpdir } from 'node:os';

const DIR = fileURLToPath(new URL('.', import.meta.url));
const REPO_ROOT = resolve(DIR, '..', '..');
const FORMATS_DIR = join(REPO_ROOT, 'superframe', 'lib', 'formats');
const BLD_DIR = join(REPO_ROOT, 'native', 'bld');
const CACHE_DIR = join(tmpdir(), 'superframe-studio-bld-cache');

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.wasm': 'application/wasm',
};

const CSP = "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'";

function runProcess(cmd, args, timeoutMs = 20000) {
  return new Promise((resolveRun) => {
    const t0 = Date.now();
    execFile(cmd, args, { timeout: timeoutMs, maxBuffer: 2 * 1024 * 1024 }, (err, stdout, stderr) => {
      resolveRun({
        ok: !err,
        exitCode: err ? (typeof err.code === 'number' ? err.code : 1) : 0,
        stdout: String(stdout || ''),
        stderr: String(stderr || ''),
        ms: Date.now() - t0,
      });
    });
  });
}

function classifyKernel(name) {
  if (/shaders?\.bld$/i.test(name)) return 'GPU Shader Library';
  if (/w11[0-9]|w10[89]/i.test(name)) return 'Frontier Solver (W108-113)';
  if (/^art_/i.test(name)) return 'Renderer Parity Port';
  if (/^raw_/i.test(name)) return 'RAW DX12 Bridge Kernel';
  return 'Core Engine Kernel';
}

export function listBuildLangKernels() {
  if (!existsSync(BLD_DIR)) return [];
  const entries = readdirSync(BLD_DIR).filter((f) => f.endsWith('.bld')).sort();
  return entries.map((name) => {
    const full = join(BLD_DIR, name);
    const st = statSync(full);
    const src = readFileSync(full, 'utf8');
    const lines = src.split(/\r?\n/);
    const plantedMatch = src.match(/--planted-[a-z0-9-]+/i);
    const hlslName = name.replace(/\.bld$/, '.hlsl');
    return {
      name,
      category: classifyKernel(name),
      bytes: st.size,
      lines: lines.length,
      hasMain: /\bfn\s+main\s*\(/.test(src),
      plantedFlag: plantedMatch ? plantedMatch[0] : null,
      hasHlsl: existsSync(join(BLD_DIR, hlslName)),
      summary: (lines.slice(0, 6).find((l) => l.startsWith('//') && !l.includes('SPDX')) || '').replace(/^\/\/\s*/, ''),
    };
  });
}

async function runBuildLangKernel(name, planted = false) {
  const safeName = basename(String(name || ''));
  if (!safeName.endsWith('.bld')) throw new Error('invalid kernel name');
  const full = join(BLD_DIR, safeName);
  if (!full.startsWith(BLD_DIR) || !existsSync(full)) throw new Error('kernel not found');

  mkdirSync(CACHE_DIR, { recursive: true });
  const ext = process.platform === 'win32' ? '.exe' : '';
  const exePath = join(CACHE_DIR, safeName.replace(/\.bld$/, ext));
  const certPath = join(CACHE_DIR, safeName.replace(/\.bld$/, '.cert.json'));

  const srcStat = statSync(full);
  const needsBuild = !existsSync(exePath) || statSync(exePath).mtimeMs < srcStat.mtimeMs;
  let buildRes = { ok: true, exitCode: 0, stdout: 'cached executable', stderr: '', ms: 0 };
  if (needsBuild) {
    buildRes = await runProcess('buildc', [full, '-O', '3', '--superopt', '--emit-cert', certPath, '-o', exePath], 30000);
    if (!buildRes.ok) {
      return { name: safeName, phase: 'compile', ...buildRes };
    }
  }
  const runArgs = [];
  if (planted) {
    const src = readFileSync(full, 'utf8');
    const pm = src.match(/--planted-[a-z0-9-]+/i);
    if (pm) runArgs.push(pm[0]);
  }
  const execRes = await runProcess(exePath, runArgs, 15000);
  return {
    name: safeName,
    phase: 'run',
    planted,
    buildMs: buildRes.ms,
    runMs: execRes.ms,
    exitCode: execRes.exitCode,
    ok: planted ? execRes.exitCode === 2 : execRes.exitCode === 0,
    stdout: execRes.stdout.trim(),
    stderr: execRes.stderr.trim(),
  };
}

export function startStudio(port = 8743) {
  const pkg = JSON.parse(readFileSync(join(REPO_ROOT, 'package.json'), 'utf8'));
  const server = createServer(async (req, res) => {
    const head = {
      'content-security-policy': CSP,
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'no-referrer',
      'cache-control': 'no-store',
    };
    try {
      const urlObj = new URL(req.url, `http://127.0.0.1:${port}`);
      const pathname = decodeURIComponent(urlObj.pathname);

      if (req.method === 'GET' && pathname === '/api/health') {
        const kernels = listBuildLangKernels();
        res.writeHead(200, { ...head, 'content-type': 'application/json' }).end(JSON.stringify({
          ok: true,
          engine: 'superframe-studio-viewport',
          version: pkg.version,
          kernels: kernels.length,
        }));
        return;
      }

      if (req.method === 'GET' && pathname === '/api/ecosystem/modules') {
        const sfKernels = listBuildLangKernels();
        const scanBld = (dir) => {
          if (!existsSync(dir)) return [];
          const out = [];
          const walk = (d, depth) => {
            if (depth > 3) return;
            for (const ent of readdirSync(d, { withFileTypes: true })) {
              const p = join(d, ent.name);
              if (ent.isDirectory() && !ent.name.startsWith('.') && ent.name !== 'node_modules' && ent.name !== 'target') {
                walk(p, depth + 1);
              } else if (ent.isFile() && ent.name.endsWith('.bld')) {
                out.push(ent.name);
              }
            }
          };
          walk(dir, 0);
          return out.sort();
        };
        const buildlangMods = scanBld(resolve(REPO_ROOT, '..', '..', 'buildlang', 'suite'));
        const flywheelMods = scanBld(resolve(REPO_ROOT, '..', 'flywheel', 'packages'));
        const rawMods = scanBld('E:/wt/raw-rt9/bld');
        res.writeHead(200, { ...head, 'content-type': 'application/json' }).end(JSON.stringify({
          ok: true,
          superframe: sfKernels.length,
          buildlang: buildlangMods.length,
          flywheel: flywheelMods.length,
          raw: rawMods.length,
          total: sfKernels.length + buildlangMods.length + flywheelMods.length + rawMods.length,
          sample: {
            superframe: sfKernels.slice(0, 12).map((k) => k.name),
            buildlang: buildlangMods.slice(0, 12),
            flywheel: flywheelMods.slice(0, 12),
            raw: rawMods.slice(0, 12),
          },
        }));
        return;
      }

      if (req.method === 'GET' && pathname === '/api/kernels') {
        res.writeHead(200, { ...head, 'content-type': 'application/json' }).end(JSON.stringify({
          version: pkg.version,
          kernels: listBuildLangKernels(),
        }));
        return;
      }

      if (req.method === 'GET' && pathname === '/api/kernels/source') {
        const safeName = basename(urlObj.searchParams.get('name') || '');
        const kind = urlObj.searchParams.get('kind') === 'hlsl' ? '.hlsl' : '.bld';
        const targetName = safeName.replace(/\.(bld|hlsl)$/, kind);
        const full = join(BLD_DIR, targetName);
        if (!full.startsWith(BLD_DIR) || !existsSync(full)) {
          res.writeHead(404, { ...head, 'content-type': 'application/json' }).end(JSON.stringify({ error: 'source not found' }));
          return;
        }
        res.writeHead(200, { ...head, 'content-type': 'application/json' }).end(JSON.stringify({
          name: targetName,
          source: readFileSync(full, 'utf8'),
        }));
        return;
      }

      if (req.method === 'POST' && pathname === '/api/forma') {
        let body = '';
        for await (const c of req) {
          body += c;
          if (body.length > 8192) throw new Error('request too large');
        }
        const parsed = JSON.parse(body || '{}');
        const pipe = String(parsed.pipe || 'box(4,4,2) | bevel(top_rim, 0.25)');
        const outDir = join(CACHE_DIR, 'forma-out');
        mkdirSync(outDir, { recursive: true });
        const formaRes = await runProcess('buildc', ['forma', '--pipe', pipe, '-o', outDir, '--json'], 20000);
        const objPath = join(outDir, 'forma_part.obj');
        const obj = existsSync(objPath) ? readFileSync(objPath, 'utf8') : '';
        res.writeHead(200, { ...head, 'content-type': 'application/json' }).end(JSON.stringify({ ...formaRes, obj }));
        return;
      }

      if (req.method === 'POST' && pathname === '/api/kernels/run') {
        let body = '';
        for await (const c of req) {
          body += c;
          if (body.length > 16384) throw new Error('request too large');
        }
        const parsed = JSON.parse(body || '{}');
        const out = await runBuildLangKernel(parsed.name, Boolean(parsed.planted));
        res.writeHead(200, { ...head, 'content-type': 'application/json' }).end(JSON.stringify(out));
        return;
      }

      // Proxy canonical superframe/lib/formats/* so viewport uses the single source of truth
      if (pathname.startsWith('/formats/')) {
        const rel = basename(pathname.slice('/formats/'.length));
        const file = join(FORMATS_DIR, rel);
        if (!file.startsWith(FORMATS_DIR) || !existsSync(file) || !TYPES[extname(file)]) {
          res.writeHead(404, head).end();
          return;
        }
        res.writeHead(200, { ...head, 'content-type': TYPES[extname(file)] }).end(readFileSync(file));
        return;
      }

      const relPath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
      const file = resolve(DIR, relPath);
      if (!file.startsWith(DIR) || !existsSync(file) || !TYPES[extname(file)]) {
        res.writeHead(404, head).end();
        return;
      }
      res.writeHead(200, { ...head, 'content-type': TYPES[extname(file)] }).end(readFileSync(file));
    } catch (e) {
      res.writeHead(400, { ...head, 'content-type': 'application/json' }).end(JSON.stringify({ error: e.message }));
    }
  });
  server.listen(port, '127.0.0.1', () => console.log(`superframe studio: http://127.0.0.1:${port}/`));
  return server;
}

if (process.argv[1] && resolve(fileURLToPath(import.meta.url)) === resolve(process.argv[1])) {
  const idx = process.argv.indexOf('--port');
  const port = idx >= 0 ? Number(process.argv[idx + 1]) : Number(process.argv[2]) || 8743;
  startStudio(port);
}
