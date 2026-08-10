const fs = require('node:fs/promises');
const path = require('node:path');

const BEHANCE_USER = process.env.BEHANCE_USER || 'genessisgarcia';
const ROOT = path.resolve(__dirname, '..');
const OUTPUT = path.join(ROOT, 'data', 'projects.json');
const PROFILE_URL = `https://www.behance.net/${BEHANCE_USER}`;
const RSS_SOURCES = [
  `https://rsshub.app/behance/${BEHANCE_USER}`,
  `https://rsshub.rssforever.com/behance/${BEHANCE_USER}`
];

const decodeHTML = value => String(value || '')
  .replace(/<!\[CDATA\[|\]\]>/g, '')
  .replace(/&amp;/g, '&')
  .replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"')
  .replace(/&#39;/g, "'")
  .replace(/&#x2F;/g, '/');

const stripHTML = value => decodeHTML(value)
  .replace(/<[^>]*>/g, ' ')
  .replace(/\s+/g, ' ')
  .trim();

const slugify = value => String(value || '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-|-$/g, '');

function inferType(text) {
  const value = String(text || '').toLowerCase();
  if (/(dashboard|inventario|inventory|sistema|system|admin|panel|crm|erp|gestión|gestion)/.test(value)) return 'dashboard';
  if (/(app|mobile|móvil|movil|ux|ui|ticket|automatización|automatizacion|tool)/.test(value)) return 'app';
  if (/(web|website|landing|site|página|pagina|servicio|ecommerce|tienda)/.test(value)) return 'web';
  return 'web';
}

function labelForType(type, text) {
  if (type === 'dashboard') return 'Dashboard · Sistema';
  if (type === 'app') return /ticket|tool|automat/i.test(text) ? 'Herramienta digital · Automatización' : 'UX/UI · App móvil';
  return /servicio/i.test(text) ? 'Web · Servicios profesionales' : 'Web · Proyecto digital';
}

function scopeForType(type) {
  return { web: 'Web', app: 'App móvil', dashboard: 'Sistema' }[type] || 'Proyecto';
}

function toolsForType(type) {
  return {
    web: ['UX/UI', 'Web', 'Responsive'],
    app: ['Mobile UI', 'Flujos', 'Prototipo'],
    dashboard: ['Dashboard', 'Data UI', 'Sistema']
  }[type] || ['UX/UI', 'Diseño', 'Web'];
}

function abbrFromTitle(title) {
  return String(title || 'Project')
    .split(/\s+/)
    .filter(Boolean)
    .map(word => word[0])
    .join('')
    .slice(0, 4)
    .toUpperCase();
}

function yearFromDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(new Date().getFullYear()) : String(date.getFullYear());
}

function imageFromHTML(html) {
  const candidates = [
    /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i,
    /<img[^>]+src=["']([^"']+)["']/i,
    /<media:content[^>]+url=["']([^"']+)["']/i,
    /<enclosure[^>]+url=["']([^"']+)["']/i
  ];
  for (const pattern of candidates) {
    const match = html.match(pattern);
    if (match?.[1]) return decodeHTML(match[1]);
  }
  return '';
}

function parseRSS(xml) {
  const items = [...xml.matchAll(/<item\b[\s\S]*?<\/item>/gi)];
  return items.map(match => {
    const item = match[0];
    const title = stripHTML(item.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]);
    const url = decodeHTML(item.match(/<link[^>]*>([\s\S]*?)<\/link>/i)?.[1]).trim();
    const pubDate = stripHTML(item.match(/<pubDate[^>]*>([\s\S]*?)<\/pubDate>/i)?.[1]);
    const rawDescription = item.match(/<description[^>]*>([\s\S]*?)<\/description>/i)?.[1] || '';
    const desc = stripHTML(rawDescription).slice(0, 180);
    const image = imageFromHTML(item + rawDescription);
    return normalizeProject({ title, url, pubDate, desc, image });
  }).filter(project => project.title && project.url);
}

function parseProfileHTML(html) {
  const urls = new Set();
  for (const match of html.matchAll(/https:\/\/www\.behance\.net\/gallery\/[0-9]+\/[^"'\\<\s]+/g)) {
    urls.add(decodeHTML(match[0]).split('?')[0]);
  }

  return [...urls].slice(0, 24).map(url => {
    const raw = decodeURIComponent(url.split('/').pop() || 'Proyecto Behance').replace(/-/g, ' ');
    return normalizeProject({ title: raw, url, desc: 'Proyecto publicado en Behance por Genessis UX Studio.', image: '' });
  });
}

function normalizeProject(project) {
  const title = stripHTML(project.title || 'Proyecto Behance');
  const text = `${title} ${project.desc || ''}`;
  const type = inferType(text);
  return {
    id: slugify(title),
    title,
    cat: labelForType(type, text),
    type,
    abbr: abbrFromTitle(title),
    url: project.url || PROFILE_URL,
    image: project.image || '',
    desc: stripHTML(project.desc || 'Proyecto publicado en Behance por Genessis UX Studio.').slice(0, 190),
    scope: scopeForType(type),
    role: type === 'dashboard' ? 'UX/UI + Sistema' : 'UX/UI + Web',
    year: yearFromDate(project.pubDate),
    tools: toolsForType(type)
  };
}

async function fetchText(url) {
  const response = await fetch(url, {
    headers: {
      'User-Agent': 'GenessisUXStudioSync/1.0',
      'Accept': 'application/rss+xml,text/xml,text/html;q=0.9,*/*;q=0.8'
    }
  });
  if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
  return response.text();
}

async function readExisting() {
  try {
    return JSON.parse(await fs.readFile(OUTPUT, 'utf8'));
  } catch (error) {
    return [];
  }
}

function mergeProjects(existing, incoming) {
  const byKey = new Map();
  const seenTitles = new Set();
  for (const project of [...incoming, ...existing]) {
    const normalized = normalizeProject(project);
    const titleKey = slugify(normalized.title);
    const key = normalized.url || normalized.id || titleKey;
    if (!key || byKey.has(key) || seenTitles.has(titleKey)) continue;
    byKey.set(key, normalized);
    seenTitles.add(titleKey);
  }
  return [...byKey.values()];
}

async function sync() {
  let incoming = [];
  const errors = [];

  for (const source of RSS_SOURCES) {
    try {
      const xml = await fetchText(source);
      incoming = parseRSS(xml);
      if (incoming.length) break;
    } catch (error) {
      errors.push(`${source}: ${error.message}`);
    }
  }

  if (!incoming.length) {
    try {
      incoming = parseProfileHTML(await fetchText(PROFILE_URL));
    } catch (error) {
      errors.push(`${PROFILE_URL}: ${error.message}`);
    }
  }

  if (!incoming.length) {
    throw new Error(`No se encontraron proyectos de Behance.\n${errors.join('\n')}`);
  }

  const existing = await readExisting();
  const merged = mergeProjects(existing, incoming);
  await fs.mkdir(path.dirname(OUTPUT), { recursive: true });
  await fs.writeFile(OUTPUT, `${JSON.stringify(merged, null, 2)}\n`, 'utf8');

  console.log(`Sincronizados ${incoming.length} proyecto(s). Total en projects.json: ${merged.length}.`);
}

sync().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
