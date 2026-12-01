// packages/engine/scripts/generate-model-manifest.ts
import * as fs from 'node:fs/promises';
import * as path from 'node:path';

async function walk(dir: string, base: string): Promise<string[]> {
  const out: string[] = [];
  let entries: Awaited<ReturnType<typeof fs.readdir>>;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      out.push(...(await walk(full, base)));
    } else if (e.isFile() && e.name.toLowerCase().endsWith('.glb')) {
      // Путь относительно base — он и будет в манифесте.
      out.push(path.relative(base, full).split(path.sep).join('/'));
    }
  }
  return out;
}

async function main() {
  const root = process.argv[2] ?? 'assets/models';
  const abs = path.resolve(root);

  let entries: Awaited<ReturnType<typeof fs.readdir>>;
  try {
    entries = await fs.readdir(abs, { withFileTypes: true });
  } catch (e: any) {
    console.error(`[manifest] cannot read ${abs}: ${e.message}`);
    process.exit(1);
  }

  const parts: Record<string, string[]> = {};
  for (const e of entries) {
    if (!e.isDirectory()) continue;
    const dir = path.join(abs, e.name);
    const glbs = (await walk(dir, abs)).sort();
    if (glbs.length > 0) parts[e.name] = glbs;
  }

  const outPath = path.join(abs, 'manifest.json');
  await fs.writeFile(
    outPath,
    JSON.stringify({ version: 1, parts }, null, 2),
    'utf-8',
  );

  console.log(`[manifest] ${outPath}`);
  for (const [k, v] of Object.entries(parts)) {
    console.log(`  ${k}: ${v.length} file(s)`);
  }
  if (Object.keys(parts).length === 0) {
    console.warn('[manifest] WARNING: no folders with *.glb found');
  }
}

void main();