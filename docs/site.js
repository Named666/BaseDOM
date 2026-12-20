export function setupSiteInteractions() {
  const menuButton = document.querySelector('.menu-toggle');
  const menu = document.querySelector('#primary-nav');

  menuButton?.addEventListener('click', () => {
    const isOpen = menuButton.getAttribute('aria-expanded') === 'true';
    menuButton.setAttribute('aria-expanded', String(!isOpen));
    menu?.classList.toggle('is-open', !isOpen);
  });

  menu?.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      menu.classList.remove('is-open');
      menuButton?.setAttribute('aria-expanded', 'false');
    });
  });

  document.querySelectorAll('.copy-button').forEach((button) => {
    button.addEventListener('click', async () => {
      const code = button.closest('.code-card')?.querySelector('pre code')?.textContent ?? '';
      const original = button.textContent;
      try {
        await navigator.clipboard.writeText(code);
        button.textContent = 'Copied';
      } catch {
        const selection = window.getSelection();
        const range = document.createRange();
        const pre = button.closest('.code-card')?.querySelector('pre');
        if (!pre || !selection) return;
        range.selectNodeContents(pre);
        selection.removeAllRanges();
        selection.addRange(range);
        button.textContent = 'Select, then copy';
      }
      window.setTimeout(() => { button.textContent = original; }, 1800);
    });
  });

  const sideLinks = [...document.querySelectorAll('.side-nav a')];
  const observedSections = sideLinks
    .map((link) => document.querySelector(link.getAttribute('href')))
    .filter(Boolean);

  if ('IntersectionObserver' in window) {
    const activeById = new Map(sideLinks.map((link) => [link.hash.slice(1), link]));
    const observer = new IntersectionObserver((entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (!visible) return;
      sideLinks.forEach((link) => {
        const active = link === activeById.get(visible.target.id);
        link.classList.toggle('active', active);
        if (active) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    }, { rootMargin: '-18% 0px -65% 0px', threshold: 0 });
    observedSections.forEach((section) => observer.observe(section));
  }
}
