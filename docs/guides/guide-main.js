import { setupSiteInteractions } from '../site.js';

const root = document.querySelector('#app');
const guide = root.dataset.guide;
try {
  const { loadComponent, mount } = await import('basedom');
  const Page = await loadComponent(new URL(`./${guide}-page.html`, import.meta.url).href);
  root.replaceChildren();
  mount(Page, root);
  setupSiteInteractions();
} catch (error) {
  root.textContent = `This guide could not be loaded: ${error.message}`;
  console.error('Unable to load BaseDOM guide.', error);
}
