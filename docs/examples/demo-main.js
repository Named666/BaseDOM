const app = document.querySelector('#app');
const demo = app.dataset.demo;

async function component(file) {
  const { loadComponent } = await import('basedom');
  return loadComponent(new URL(file, import.meta.url).href);
}

try {
  if (demo === 'todo') {
    const { loadComponent, mount, registerComponent } = await import('basedom');
    const TodoItem = await loadComponent(new URL('./todo-item.html', import.meta.url).href);
    await registerComponent('todo-item', TodoItem);
    const TodoPage = await loadComponent(new URL('./todo-page.html', import.meta.url).href);
    app.replaceChildren();
    mount(TodoPage, app);
  } else if (demo === 'routing') {
    const { defineRoute, initialize, mount, navigate, startRouter } = await import('basedom');
    const Guide = await component('./routing-guide.html');
    app.replaceChildren();
    mount(Guide, app);
    const [Layout, Home, About, Profile] = await Promise.all([
      component('./routing-layout.html'),
      component('./routing-home.html'),
      component('./routing-about.html'),
      component('./routing-profile.html')
    ]);
    defineRoute({
      path: '/',
      component: Layout,
      children: [
        { path: '', component: Home },
        { path: 'about', component: About },
        {
          path: 'profile/:name',
          component: Profile,
          load({ params, signal }) {
            return new Promise((resolve, reject) => {
              const timer = setTimeout(() => resolve({
                greeting: `Loaded profile data for ${params.name}.`,
                detail: 'This value arrived before the profile screen mounted.'
              }), 650);
              signal.addEventListener('abort', () => {
                clearTimeout(timer);
                const error = new Error('Navigation was replaced.');
                error.name = 'AbortError';
                reject(error);
              }, { once: true });
            });
          }
        }
      ]
    });
    initialize('#route-app');
    startRouter({ mode: 'hash' });
    await navigate(location.hash || '/');
  } else {
    const { mount } = await import('basedom');
    const page = await component(`./${demo}-page.html`);
    app.replaceChildren();
    mount(page, app);
  }
} catch (error) {
  const message = document.createElement('p');
  message.className = 'boot-error';
  message.textContent = `This playground could not start: ${error.message}`;
  app.replaceChildren(message);
  console.error(`Unable to start the ${demo} playground.`, error);
}
