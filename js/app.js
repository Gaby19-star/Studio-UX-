// STORAGE HELPERS
const STORE = {
  get: key => {
    try { return JSON.parse(localStorage.getItem(key)); }
    catch (error) { return null; }
  },
  set: (key, value) => {
    try { localStorage.setItem(key, JSON.stringify(value)); }
    catch (error) { console.warn('No se pudo guardar en localStorage.', error); }
  }
};

const BEHANCE_PROFILE = 'https://www.behance.net/genessisgarcia';

const DEFAULT_PROJECTS = [
  {
    id: 'servicios-profesionales-de-limpieza',
    title: 'Servicios profesionales de limpieza',
    cat: 'Web · Servicios profesionales',
    type: 'web',
    abbr: 'SP',
    url: BEHANCE_PROFILE,
    image: '',
    desc: 'Presentación digital para un servicio local, enfocada en confianza, claridad de oferta y contacto rápido.',
    scope: 'Landing',
    role: 'UX/UI + Web',
    year: '2026',
    tools: ['UX/UI', 'Web', 'Responsive', 'Servicios']
  },
  {
    id: 'app-del-reciclaje',
    title: 'App del reciclaje',
    cat: 'UX/UI · App móvil',
    type: 'app',
    abbr: 'REC',
    url: BEHANCE_PROFILE,
    image: '',
    desc: 'Experiencia móvil orientada a educación ambiental, hábitos de reciclaje y navegación simple para usuarios cotidianos.',
    scope: 'App móvil',
    role: 'UX Research + UI',
    year: '2026',
    tools: ['Mobile UI', 'Flujos', 'Prototipo', 'Sostenibilidad']
  },
  {
    id: 'generador-de-ticket',
    title: 'Generador de ticket',
    cat: 'Herramienta digital · Automatización',
    type: 'app',
    abbr: 'GT',
    url: BEHANCE_PROFILE,
    image: '',
    desc: 'Interfaz funcional para generar tickets de forma rápida, reduciendo pasos repetitivos y errores de captura.',
    scope: 'Tool UI',
    role: 'Producto + UI',
    year: '2026',
    tools: ['Product UI', 'Automatización', 'Formularios', 'Flujos']
  },
  {
    id: 'sistema-de-inventario',
    title: 'Sistema de inventario',
    cat: 'Dashboard · Gestión operativa',
    type: 'dashboard',
    abbr: 'INV',
    url: BEHANCE_PROFILE,
    image: '',
    desc: 'Sistema de control para organizar productos, revisar estados y facilitar decisiones de inventario desde un panel claro.',
    scope: 'Dashboard',
    role: 'UX/UI + Sistema',
    year: '2026',
    tools: ['Dashboard', 'Data UI', 'Inventario', 'Operaciones']
  }
];

const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#039;'
}[char]));

const safeURL = value => {
  const raw = String(value || '').trim();
  if (!raw) return '';
  try {
    const url = new URL(raw, window.location.href);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
  } catch (error) {
    return '';
  }
};

const slugify = value => String(value || '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-|-$/g, '');

let projectsCache = DEFAULT_PROJECTS;
let activeProjectFilter = 'all';

function getProjects() {
  return projectsCache;
}

function normalizeProject(project) {
  const title = project.title || 'Proyecto Behance';
  const type = project.type || inferProjectType(`${title} ${project.cat || ''} ${(project.tools || []).join(' ')}`);
  return {
    id: project.id || slugify(title),
    type,
    cat: project.cat || labelForType(type),
    abbr: project.abbr || title.split(/\s+/).map(word => word[0]).join('').slice(0, 4).toUpperCase(),
    url: project.url || BEHANCE_PROFILE,
    image: project.image || '',
    desc: project.desc || 'Proyecto publicado en Behance por Genessis UX Studio.',
    scope: project.scope || scopeForType(type),
    role: project.role || 'Diseño digital',
    year: project.year || String(new Date().getFullYear()),
    tools: Array.isArray(project.tools) && project.tools.length ? project.tools : toolsForType(type),
    title
  };
}

function inferProjectType(text) {
  const value = String(text || '').toLowerCase();
  if (/(dashboard|inventario|inventory|sistema|system|admin|panel|crm|erp|gestión|gestion)/.test(value)) return 'dashboard';
  if (/(app|mobile|móvil|movil|ux|ui|ticket|automatización|automatizacion|tool)/.test(value)) return 'app';
  if (/(web|website|landing|site|página|pagina|servicio|ecommerce|tienda)/.test(value)) return 'web';
  return 'web';
}

function labelForType(type) {
  return {
    web: 'Web · Proyecto digital',
    app: 'UX/UI · App móvil',
    dashboard: 'Dashboard · Sistema'
  }[type] || 'Proyecto digital';
}

function tagForType(type) {
  return { web: 'Web', app: 'App', dashboard: 'Sistema' }[type] || 'Web';
}

function scopeForType(type) {
  return {
    web: 'Web',
    app: 'App móvil',
    dashboard: 'Sistema'
  }[type] || 'Proyecto';
}

function toolsForType(type) {
  return {
    web: ['UX/UI', 'Web', 'Responsive'],
    app: ['Mobile UI', 'Flujos', 'Prototipo'],
    dashboard: ['Dashboard', 'Data UI', 'Sistema']
  }[type] || ['UX/UI', 'Diseño', 'Web'];
}

async function loadProjects() {
  try {
    const response = await fetch('data/projects.json', { cache: 'no-store' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    if (!Array.isArray(data)) throw new Error('projects.json debe ser un array.');
    projectsCache = data.map(normalizeProject);
  } catch (error) {
    console.warn('Usando proyectos de respaldo. No se pudo cargar data/projects.json.', error);
    projectsCache = DEFAULT_PROJECTS.map(normalizeProject);
  }
}

function toggleMenu(forceOpen) {
  const nav = document.getElementById('navbar');
  const btn = document.querySelector('.nav-toggle');
  const shouldOpen = typeof forceOpen === 'boolean' ? forceOpen : !nav.classList.contains('menu-open');
  nav.classList.toggle('menu-open', shouldOpen);
  btn?.setAttribute('aria-expanded', String(shouldOpen));
  btn?.setAttribute('aria-label', shouldOpen ? 'Cerrar menú' : 'Abrir menú');
}

function renderPortfolio() {
  const projects = getProjects()
    .map(normalizeProject)
    .filter(project => activeProjectFilter === 'all' || project.type === activeProjectFilter);
  const grid = document.getElementById('portfolio-grid');
  if (!grid) return;

  if (!projects.length) {
    grid.innerHTML = '<p style="color:var(--muted);font-size:14px;padding:40px;">No hay proyectos en esta categoría.</p>';
    return;
  }

  grid.innerHTML = projects.map(project => {
    const image = safeURL(project.image);
    return `
      <button class="portfolio-item" type="button" onclick="openProjectModal('${escapeHTML(project.id)}')">
        <div class="portfolio-thumb" style="${image ? `background-image:url('${escapeHTML(image)}')` : ''}">
          <span class="portfolio-type-tag">${escapeHTML(tagForType(project.type))}</span>
          ${image ? '' : `<span class="pi-inner">${escapeHTML(String(project.abbr || '').slice(0, 5))}</span>`}
        </div>
        <div class="portfolio-info">
          <div class="portfolio-cat">${escapeHTML(project.cat)}</div>
          <div class="portfolio-title">${escapeHTML(project.title)}</div>
          <p class="portfolio-desc">${escapeHTML(project.desc)}</p>
          <div class="portfolio-meta">
            <span>${escapeHTML(project.scope)}</span>
            <span>${escapeHTML(project.year)}</span>
          </div>
          <div class="portfolio-tools">
            ${(project.tools || []).slice(0, 3).map(tool => `<span class="portfolio-tool">${escapeHTML(tool)}</span>`).join('')}
          </div>
          <span class="portfolio-tag">Ver detalle →</span>
        </div>
      </button>`;
  }).join('');
}

function setPortfolioFilter(filter, btn) {
  activeProjectFilter = filter;
  document.querySelectorAll('.portfolio-filter').forEach(el => el.classList.remove('active'));
  btn?.classList.add('active');
  renderPortfolio();
}

function openProjectModal(id) {
  const project = getProjects().map(normalizeProject).find(item => String(item.id) === String(id));
  if (!project) return;

  const modal = document.getElementById('project-modal');
  const preview = document.getElementById('project-modal-preview');
  const image = safeURL(project.image);

  preview.textContent = image ? '' : String(project.abbr || '').slice(0, 5);
  preview.style.backgroundImage = image ? `linear-gradient(rgba(11,11,15,0.35), rgba(11,11,15,0.75)), url('${image}')` : '';
  preview.style.backgroundSize = image ? 'cover' : '';
  preview.style.backgroundPosition = image ? 'center' : '';
  document.getElementById('project-modal-cat').textContent = project.cat;
  document.getElementById('project-modal-title').textContent = project.title;
  document.getElementById('project-modal-desc').textContent = project.desc;
  document.getElementById('project-modal-meta').innerHTML = [
    ['Alcance', project.scope],
    ['Rol', project.role],
    ['Año', project.year]
  ].map(([label, value]) => `<div><span>${escapeHTML(label)}</span><strong>${escapeHTML(value)}</strong></div>`).join('');
  document.getElementById('project-modal-tools').innerHTML = (project.tools || [])
    .map(tool => `<span>${escapeHTML(tool)}</span>`).join('');
  document.getElementById('project-modal-link').href = safeURL(project.url) || BEHANCE_PROFILE;
  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}

function closeProjectModal() {
  const modal = document.getElementById('project-modal');
  const preview = document.getElementById('project-modal-preview');
  modal.classList.remove('open');
  modal.setAttribute('aria-hidden', 'true');
  preview.style.backgroundImage = '';
  preview.style.backgroundSize = '';
  preview.style.backgroundPosition = '';
  document.body.style.overflow = '';
}

function sendContactMessage(event) {
  event.preventDefault();
  const name = document.getElementById('contact-name').value.trim();
  const email = document.getElementById('contact-email').value.trim();
  const message = document.getElementById('contact-message').value.trim();
  const text = encodeURIComponent(`Hola Genessis UX Studio, soy ${name}. Mi correo es ${email}. ${message}`);
  window.open(`https://t.me/Genessisgarcia1?text=${text}`, '_blank', 'noopener');
}

function openTelegramPlan(planName) {
  const text = encodeURIComponent(`Hola Genessis UX Studio, me interesa el plan "${planName}". ¿Podrías darme más detalles?`);
  window.open(`https://t.me/Genessisgarcia1?text=${text}`, '_blank', 'noopener');
}

function toggleFaq(el) {
  const item = el.parentElement;
  const isOpen = item.classList.contains('open');
  document.querySelectorAll('.faq-item').forEach(faq => faq.classList.remove('open'));
  if (!isOpen) item.classList.add('open');
}

window.addEventListener('scroll', () => {
  document.getElementById('navbar').classList.toggle('scrolled', window.scrollY > 40);
});

document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  toggleMenu(false);
  closeProjectModal();
});

document.addEventListener('DOMContentLoaded', async () => {
  document.getElementById('current-year').textContent = new Date().getFullYear();
  document.querySelectorAll('.nav-links a').forEach(link => link.addEventListener('click', () => toggleMenu(false)));
  document.querySelectorAll('.portfolio-filter').forEach(btn => {
    btn.addEventListener('click', () => setPortfolioFilter(btn.dataset.filter || 'all', btn));
  });

  await loadProjects();
  renderPortfolio();

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.style.opacity = '1';
      entry.target.style.transform = 'translateY(0)';
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.08 });

  document.querySelectorAll('.reveal').forEach((el, index) => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(24px)';
    el.style.transitionDelay = (index % 3) * 80 + 'ms';
    observer.observe(el);
  });
});