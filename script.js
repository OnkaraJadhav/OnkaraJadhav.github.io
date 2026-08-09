const navigationButton = document.querySelector('.nav-toggle');
const navigation = document.querySelector('.site-nav');
const navigationLinks = [...navigation.querySelectorAll('a[data-view]')];
const sections = [...document.querySelectorAll('.view-section')];
const inPageViewLinks = [...document.querySelectorAll('[data-open-view]')];
const projectDetailSection = document.querySelector('#project-detail');
const defaultDocumentTitle = document.title;

const legacyProjectPages = Object.freeze({
  'project-podiff': 'projects/podiff.html',
  'project-patch-podiff': 'projects/patch-podiff-vit.html',
  'project-sst': 'projects/sst-downscaling.html',
  'project-medpodiff': 'projects/medpodiff.html',
  'project-wind': 'projects/wind-engineering.html',
  'project-finance': 'projects/financial-risk.html',
  'project-implants': 'projects/thermoelectric-implants.html'
});

const projectTitles = Object.freeze({
  'project-podiff': 'PODiff',
  'project-patch-podiff': 'Patch-PODiff-ViT',
  'project-sst': 'Residual correction neural nets: SST downscaling',
  'project-medpodiff': 'medPODiff',
  'project-wind': 'Multi-fidelity AI for wind engineering',
  'project-finance': 'Reduced-order modelling for financial risk',
  'project-implants': 'Thermoelectric generators for active implants'
});

const projectRoutes = new Map(
  Object.entries(legacyProjectPages).map(([route, path]) => [new URL(path, document.baseURI).pathname, route])
);
const frameMessageSource = 'onkar-project-frame';
let projectRequestId = 0;

function isProjectUrl(url) {
  return url.origin === window.location.origin &&
    projectRoutes.has(url.pathname);
}

function projectRoute(url) {
  return projectRoutes.get(url.pathname) || 'project-detail';
}

function openView(viewName, targetId, updateHistory = true, shouldScroll = true) {
  if (viewName !== 'project-detail') {
    projectRequestId += 1;
    projectDetailSection.replaceChildren();
    projectDetailSection.removeAttribute('aria-busy');
    document.title = defaultDocumentTitle;
  }

  sections.forEach((section) => {
    section.hidden = section.dataset.page !== viewName;
  });

  const navigationView = viewName.startsWith('project-') ? 'projects' : viewName;
  navigationLinks.forEach((link) => {
    const isActive = link.dataset.view === navigationView &&
      (navigationView !== 'home' || link.hash === `#${targetId}`);
    link.classList.toggle('active', isActive);
    if (isActive) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });

  navigation.classList.remove('is-open');
  navigationButton.setAttribute('aria-expanded', 'false');

  const target = document.getElementById(targetId);

  if (shouldScroll && target) {
    target.scrollIntoView({ behavior: 'auto', block: 'start' });
  }
  if (updateHistory) history.pushState({ viewName, targetId }, '', `#${targetId}`);
}

function finishProjectLoad(frame, title) {
  const frameShell = frame.closest('.project-frame-shell');
  frameShell?.classList.add('is-loaded');
  frameShell?.querySelector('.project-detail-status')?.remove();
  projectDetailSection.removeAttribute('aria-busy');
  if (title) document.title = title;
}

function openProject(projectPath, updateHistory = true) {
  const projectUrl = new URL(projectPath, document.baseURI);
  projectUrl.searchParams.delete('embedded');

  const requestId = ++projectRequestId;
  const route = projectRoute(projectUrl);
  const projectTitle = projectTitles[route] || 'Research project';

  openView('project-detail', 'project-detail', false);
  projectDetailSection.setAttribute('aria-busy', 'true');

  if (updateHistory) {
    history.pushState(
      { viewName: 'project-detail', targetId: 'project-detail', projectPath: projectUrl.href },
      '',
      `#${route}`
    );
  }

  const frameUrl = new URL(projectUrl.href);
  frameUrl.searchParams.set('embedded', '1');

  const frameShell = document.createElement('div');
  frameShell.className = 'project-frame-shell';

  const toolbar = document.createElement('div');
  toolbar.className = 'embedded-project-toolbar';

  const backLink = document.createElement('a');
  backLink.className = 'project-back-link';
  backLink.href = '#projects';
  backLink.dataset.openView = 'projects';
  backLink.textContent = '\u2190 Back to Research';
  toolbar.append(backLink);

  const status = document.createElement('p');
  status.className = 'project-detail-status';
  status.setAttribute('role', 'status');
  status.textContent = 'Loading project details\u2026';

  const frame = document.createElement('iframe');
  frame.className = 'embedded-project-frame';
  frame.src = frameUrl.href;
  frame.title = `${projectTitle} project details`;
  frame.loading = 'eager';
  frame.dataset.requestId = String(requestId);
  frame.addEventListener('load', () => {
    if (requestId !== projectRequestId) return;
    finishProjectLoad(frame, `${projectTitle} | Onkar Jadhav`);
  });

  frameShell.append(toolbar, status, frame);
  projectDetailSection.replaceChildren(frameShell);

  requestAnimationFrame(() => {
    if (!projectDetailSection.hidden) {
      projectDetailSection.scrollIntoView({ behavior: 'auto', block: 'start' });
    }
  });
}

function viewFromHash() {
  const targetId = window.location.hash.slice(1) || 'home';
  const projectPath = legacyProjectPages[targetId];
  if (projectPath) {
    return { viewName: 'project-detail', targetId: 'project-detail', projectPath };
  }

  const link = navigationLinks.find((item) => item.hash === `#${targetId}`);
  if (link) return { viewName: link.dataset.view, targetId };

  const section = sections.find((item) => item.id === targetId);
  return section
    ? { viewName: section.dataset.page, targetId }
    : { viewName: 'home', targetId: 'home' };
}

function followRoute(route, updateHistory = false, shouldScroll = true) {
  if (route.projectPath) {
    openProject(route.projectPath, updateHistory);
  } else {
    openView(route.viewName, route.targetId, updateHistory, shouldScroll);
  }
}

navigationButton.addEventListener('click', () => {
  const isOpen = navigation.classList.toggle('is-open');
  navigationButton.setAttribute('aria-expanded', String(isOpen));
});

navigationLinks.forEach((link) => {
  link.addEventListener('click', (event) => {
    event.preventDefault();
    openView(link.dataset.view, link.hash.slice(1));
  });
});

inPageViewLinks.forEach((link) => {
  link.addEventListener('click', (event) => {
    event.preventDefault();
    openView(link.dataset.openView, link.hash.slice(1));
  });
});

document.addEventListener('click', (event) => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

  const link = event.target.closest('a[href]');
  if (!link || link.target === '_blank' || link.hasAttribute('download')) return;

  if (link.dataset.openView) {
    event.preventDefault();
    const returnsToResearch = link.classList.contains('project-back-link');
    openView(link.dataset.openView, link.hash.slice(1) || 'home');
    if (returnsToResearch) {
      requestAnimationFrame(() => document.querySelector('#projects-heading')?.focus({ preventScroll: true }));
    }
    return;
  }

  const url = new URL(link.href, document.baseURI);
  if (!isProjectUrl(url)) return;

  event.preventDefault();
  openProject(url.href);
});

window.addEventListener('message', (event) => {
  const frame = projectDetailSection.querySelector('iframe.embedded-project-frame');
  const data = event.data;
  const frameUrl = frame ? new URL(frame.src) : null;
  const trustedOrigin = frameUrl?.protocol === 'file:' || event.origin === frameUrl?.origin;

  if (
    projectDetailSection.hidden ||
    !frame ||
    frame.dataset.requestId !== String(projectRequestId) ||
    event.source !== frame.contentWindow ||
    !trustedOrigin ||
    !data ||
    data.source !== frameMessageSource
  ) return;

  if (data.type === 'resize') {
    const height = Number(data.height);
    if (Number.isFinite(height)) {
      frame.style.height = `${Math.min(Math.max(Math.ceil(height), 400), 100000)}px`;
    }
    finishProjectLoad(frame, data.title || document.title);
    return;
  }

  if (data.type === 'open-project') {
    const url = new URL(data.href, document.baseURI);
    if (isProjectUrl(url)) openProject(url.href);
    return;
  }

  if (data.type === 'open-shell-view') {
    const targetId = data.targetId || 'home';
    const link = navigationLinks.find((item) => item.hash === `#${targetId}`);
    const section = sections.find((item) => item.id === targetId);
    if (link || section) openView(link?.dataset.view || section.dataset.page, targetId);
  }
});

window.addEventListener('popstate', () => {
  followRoute(viewFromHash(), false);
});

const initialRoute = viewFromHash();

if (window.location.hash) {
  followRoute(initialRoute, false, true);
} else {
  followRoute(initialRoute, false, false);
  window.scrollTo(0, 0);
}

document.querySelector('#current-year').textContent = new Date().getFullYear();