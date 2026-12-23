// 校验构建后的内部链接与图片引用，确保没有 404 目标。

import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { pageOutputFile } from '../page-registry.mjs';

function targetExists(distDir, rawPath) {
  const clean = rawPath.split('?')[0].split('#')[0];
  if (!clean || clean === '/') return existsSync(path.join(distDir, 'index.html'));
  const relative = clean.replace(/^\/+/, '');
  if (clean.endsWith('/')) return existsSync(path.join(distDir, relative, 'index.html'));
  if (path.extname(relative)) return existsSync(path.join(distDir, relative));
  return (
    existsSync(path.join(distDir, relative, 'index.html')) ||
    existsSync(path.join(distDir, relative))
  );
}

export function validateBuiltLinks({ pages, distDir }) {
  const errors = [];
  const files = [...pages.map((page) => pageOutputFile(distDir, page)), path.join(distDir, '404.html')];
  const checked = new Set();
  let linkCount = 0;

  for (const file of files) {
    if (!existsSync(file)) {
      errors.push(`Missing output file: ${file}`);
      continue;
    }
    const html = readFileSync(file, 'utf8');
    if (html.includes('/assets/undefined')) errors.push(`Output contains /assets/undefined: ${file}`);

    for (const match of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      const ref = match[1];
      if (!ref || ref.startsWith('#') || ref.startsWith('//')) continue;
      if (/^(?:https?:|mailto:|tel:|javascript:|data:)/.test(ref)) continue;
      if (!ref.startsWith('/')) continue;
      linkCount += 1;
      const key = ref.split('?')[0].split('#')[0];
      if (checked.has(key)) continue;
      checked.add(key);
      if (!targetExists(distDir, ref)) {
        errors.push(`Broken internal reference "${ref}" in ${path.relative(distDir, file)}`);
      }
    }
  }

  if (errors.length) {
    throw new Error(`Link validation failed (${errors.length}):\n- ${errors.slice(0, 30).join('\n- ')}`);
  }
  console.log(`[validate:links] ${files.length} HTML files, ${linkCount} internal references, ${checked.size} unique targets`);
}
