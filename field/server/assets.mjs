export const fileTypes = Object.freeze({
  html: 'text/html',
  json: 'application/json',
  css: 'text/css',
  mjs: 'text/javascript',
  svg: 'image/svg+xml',
  png: 'image/png',
  webp: 'image/webp',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg'
});

export const notes = Object.freeze({
  '/kenan-sources': 'KENAN-SOURCES.md',
  '/research': 'RESEARCH.md',
  '/pair-profile': 'PAIR-PROFILE.md',
  '/product': 'PRODUCT.md',
  '/provenance': 'PROVENANCE.md',
  '/materials': 'MATERIALS.md'
});

export const pages = Object.freeze({
  '/activity': '/activity.html',
  '/market': '/market.html',
  '/guide': '/shores.html',
  '/field': '/index.html',
  '/perham-study': '/perham-study.html',
  '/canary': '/canary.html',
  '/press': '/press.html',
  '/theme-press': '/theme-press.html',
  '/theme-workshop': '/theme-workshop.html',
  '/press-proof': '/press.html',
  '/impressions': '/impressions.html',
  '/print-study': '/recognition-study.html',
  '/print-study/v1': '/print-study.html',
  '/print-study/v2': '/print-study.html',
  '/pairs': '/pairs.html',
  '/pair': '/pair.html',
  '/editions': '/editions.html',
  '/atlas': '/atlas.html',
  '/characters': '/characters.html',
  '/surgery': '/surgery.html'
});

export function contentType(type) {
  return type.startsWith('text/') ? type + '; charset=utf-8' : type;
}
