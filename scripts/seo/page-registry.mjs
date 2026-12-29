// 统一页面注册表：工具页、Pokédex、Generation、Type 与 Pokémon 详情页共用。

export function createPage({
  type,
  path,
  slug,
  title,
  description,
  h1,
  body,
  breadcrumbs = [],
  indexable = true,
  script = null,
  ogImage = null,
  ogImageWidth = 1200,
  ogImageHeight = 630,
  ogTitle = null,
  activeKey = null,
  faqs = [],
  data = null,
  dataAttrs = '',
}) {
  return {
    type,
    path,
    slug,
    title,
    description,
    h1,
    body,
    breadcrumbs,
    indexable,
    script,
    ogImage,
    ogImageWidth,
    ogImageHeight,
    ogTitle: ogTitle || h1,
    activeKey: activeKey || type,
    faqs,
    data,
    dataAttrs,
  };
}

export function pageOutputFile(distDir, page) {
  const relative = page.path.replace(/^\/+|\/+$/g, '');
  return relative ? `${distDir}/${relative}/index.html` : `${distDir}/index.html`;
}
