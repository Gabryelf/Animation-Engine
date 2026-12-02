// packages/engine/scripts/generate-model-manifest.ts
import * as fs from 'node:fs/promises';
import * as path from 'node:path';

async function walk(dir: string, base: string, ext: string): Promise<string[]> {
  const out: string[] = [];
  let entries;
  try { entries = await fs.readdir(dir, { withFileTypes: true }); } catch { return out; }
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(full, base, ext)));
    else if (e.isFile() && e.name.toLowerCase().endsWith(ext)) {
      out.push(path.relative(base, full).split(path.sep).join('/'));
    }
  }
  return out;
}

async function main() {
  const modelsRoot = path.resolve(process.argv[2] ?? 'packages/editor/public/assets/models');
  const imagesRoot = path.resolve(process.argv[3] ?? 'packages/editor/public/assets/images');

  const parts: Record<string, string[]> = {};
  const images: Record<string, string[]> = {};

  let entries;
  try { entries = await fs.readdir(modelsRoot, { withFileTypes: true }); }
  catch (e: any) { console.error(`[manifest] cannot read ${modelsRoot}: ${e.message}`); process.exit(1); }

  for (const e of entries) {
    if (!e.isDirectory()) continue;
    const glbs = (await walk(path.join(modelsRoot, e.name), modelsRoot, '.glb')).sort();
    if (glbs.length > 0) parts[e.name] = glbs;
  }

  try {
    const imgEntries = await fs.readdir(imagesRoot, { withFileTypes: true });
    for (const e of imgEntries) {
      if (!e.isDirectory()) continue;
      const pngs = (await walk(path.join(imagesRoot, e.name), imagesRoot, '.png')).sort();
      if (pngs.length > 0) images[e.name] = pngs;
    }
  } catch { /* images могут отсутствовать */ }

  const outPath = path.join(modelsRoot, 'manifest.json');
  await fs.writeFile(outPath, JSON.stringify({ version: 1, parts, images }, null, 2), 'utf-8');
  console.log(`[manifest] ${outPath}`);
  for (const [k, v] of Object.entries(parts)) console.log(`  ${k}: ${v.length} glb, ${(images[k] ?? []).length} png`);
}
void main();