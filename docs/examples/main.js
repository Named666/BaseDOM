const root = document.querySelector('#app');
try {
  const { loadComponent, mount } = await import('basedom');
  const Examples = await loadComponent(new URL('./Examples.html', import.meta.url).href);
  root.replaceChildren();
  mount(Examples, root);
} catch (error) {
  root.textContent = `The examples could not be loaded: ${error.message}`;
  console.error('Unable to load the BaseDOM example gallery.', error);
}
