(() => {
  const isEmbedded = window.parent !== window &&
    new URLSearchParams(window.location.search).get('embedded') === '1';

  if (!isEmbedded) return;

  const messageSource = 'onkar-project-frame';
  const projectFiles = new Set([
    'podiff.html',
    'patch-podiff-vit.html',
    'sst-downscaling.html',
    'medpodiff.html',
    'wind-engineering.html',
    'financial-risk.html',
    'thermoelectric-implants.html'
  ]);
  const parentOrigin = window.location.protocol === 'file:' ? '*' : window.location.origin;
  document.documentElement.classList.add('is-embedded-project');

  function postHeight() {
    const body = document.body;
    if (!body) return;

    const bodyRect = body.getBoundingClientRect();
    const lastElementBottom = body.lastElementChild?.getBoundingClientRect().bottom || bodyRect.bottom;
    const height = Math.ceil(Math.max(bodyRect.height, lastElementBottom - bodyRect.top));

    window.parent.postMessage({
      source: messageSource,
      type: 'resize',
      height,
      title: document.title
    }, parentOrigin);
  }

  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    const link = event.target.closest('a[href]');
    if (!link || link.target === '_blank' || link.hasAttribute('download')) return;

    const url = new URL(link.href, window.location.href);
    const projectRootPath = new URL('./', window.location.href).pathname;
    const shellUrl = new URL('../index.html', window.location.href);
    const sameOrigin = url.origin === window.location.origin;
    const projectFile = url.pathname.split('/').pop();
    const sameDocumentFragment = sameOrigin &&
      url.pathname === window.location.pathname &&
      url.search === window.location.search &&
      Boolean(url.hash);

    if (sameDocumentFragment) return;

    if (sameOrigin && url.pathname.startsWith(projectRootPath) && projectFiles.has(projectFile)) {
      event.preventDefault();
      window.parent.postMessage({
        source: messageSource,
        type: 'open-project',
        href: url.href
      }, parentOrigin);
      return;
    }

    if (sameOrigin && url.pathname === shellUrl.pathname) {
      event.preventDefault();
      window.parent.postMessage({
        source: messageSource,
        type: 'open-shell-view',
        targetId: url.hash.slice(1) || 'home'
      }, parentOrigin);
    }
  });

  window.addEventListener('load', postHeight);
  document.addEventListener('DOMContentLoaded', postHeight);
  document.fonts?.ready.then(postHeight);

  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(postHeight);
    observer.observe(document.documentElement);
    if (document.body) observer.observe(document.body);
  }
})();
