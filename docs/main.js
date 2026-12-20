import { setupSiteInteractions } from './site.js';

const root = document.querySelector('#app');

try {
  const { loadComponent, mount } = await import('basedom');
  const Docs = await loadComponent(new URL('./App.html', import.meta.url).href);
  root.replaceChildren();
  mount(Docs, root);
  setupSiteInteractions();
} catch (error) {
  const message = document.createElement('p');
  message.className = 'boot-error';
  message.textContent = 'The BaseDOM modules could not be loaded. Check your connection and refresh this page.';
  root.replaceChildren(message);
  console.error('Unable to start the BaseDOM documentation site.', error);
}
