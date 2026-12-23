// 校验页面注册表：路径、slug 唯一性，必填元信息与标题/描述长度。

import { existsSync } from 'node:fs';
import path from 'node:path';

export function validatePageRegistry(pages, { assetsDir }) {
  const errors = [];
  const paths = new Set();
  const slugs = new Set();

  for (const page of pages) {
    if (!page.type) errors.push(`Page missing type: ${page.path}`);
    if (!page.path || !page.path.startsWith('/') || !page.path.endsWith('/')) {
      errors.push(`Invalid page path: ${page.path}`);
    }
    if (/[?#]/.test(page.path) || page.path.includes('//')) {
      errors.push(`Page path contains query/hash or duplicate slash: ${page.path}`);
    }
    if (page.path.split('/').some((part) => part === '.' || part === '..')) {
      errors.push(`Page path contains traversal segment: ${page.path}`);
    }
    if (paths.has(page.path)) errors.push(`Duplicate page path: ${page.path}`);
    paths.add(page.path);

    if (slugs.has(page.slug)) errors.push(`Duplicate page slug: ${page.slug}`);
    slugs.add(page.slug);

    for (const field of ['title', 'description', 'h1', 'body']) {
      if (!page[field] || !String(page[field]).trim()) {
        errors.push(`Page missing ${field}: ${page.path}`);
      }
    }
    if (page.title.length > 65) {
      errors.push(`Title too long (${page.title.length}): ${page.path} — ${page.title}`);
    }
    if (page.description.length > 160) {
      errors.push(`Description too long (${page.description.length}): ${page.path}`);
    }
    if (typeof page.indexable !== 'boolean') {
      errors.push(`Page indexable must be boolean: ${page.path}`);
    }
    if (page.script && !existsSync(path.join(assetsDir, page.script))) {
      errors.push(`Page script does not exist: ${page.script} (${page.path})`);
    }
    if (page.type !== 'tool' && !page.script) {
      // 纯内容页允许不加载 JS，这里仅保留显式结构检查。
      if (page.body.includes('/assets/undefined')) {
        errors.push(`Page body references /assets/undefined: ${page.path}`);
      }
    }
    if (page.type === 'tool' && !page.faqs?.length) {
      errors.push(`Tool page missing FAQs: ${page.path}`);
    }
  }

  if (errors.length) {
    throw new Error(`Page registry validation failed (${errors.length}):\n- ${errors.slice(0, 30).join('\n- ')}`);
  }
  const indexable = pages.filter((page) => page.indexable).length;
  console.log(`[validate:pages] ${pages.length} pages (${indexable} indexable, ${pages.length - indexable} noindex)`);
}
