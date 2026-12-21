import { setupSiteInteractions } from '../site.js';

const root = document.querySelector('#app');
try {
  const { loadComponent, mount } = await import('basedom');
  const Guides = await loadComponent(new URL('./Guides.html', import.meta.url).href);
  root.replaceChildren();
  mount(Guides, root);
  setupSiteInteractions();
} catch (error) {
  root.textContent = `The guides could not be loaded: ${error.message}`;
  console.error('Unable to load the BaseDOM guides.', error);
}
