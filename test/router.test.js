import assert from 'node:assert/strict';
import { describe, it, beforeEach } from 'node:test';
import { defineSfc } from '../sfc.js';
import { defineRoute, resetRoutes, startRouter } from '../router.js';
import { initialize, resetRenderState } from '../render.js';
import { navigate, setCurrentRoute } from '../navigation.js';
import { onUnmount } from '../lifecycle.js';

const Layout = defineSfc({
  template: `<div class="shell"><header>App</header><main x-outlet></main></div>`
});

let homeStops = 0;

const Home = defineSfc({
  template: `<section><h1>Home</h1><input class="name" value="Ada"></section>`,
  setup() {
    onUnmount(() => { homeStops += 1; });
    return {};
  }
});

const About = defineSfc({
  template: `<section><h1>About</h1><p>Second screen</p></section>`
});

describe('two-screen SPA', { concurrency: false }, () => {
  beforeEach(() => {
    resetRoutes();
    resetRenderState();
    setCurrentRoute(null);
    homeStops = 0;
    window.scrollTo = () => {};
    document.body.innerHTML = '<div id="app"></div>';
    document.title = '';
    history.replaceState({}, '', '/');
    defineRoute({
      path: '/',
      component: Layout,
      children: [
        { path: '', component: Home },
        { path: 'about', component: About }
      ]
    });
    initialize('#app');
    startRouter();
  });

  it('keeps the layout mounted, swaps the outlet, and focuses the new heading', async () => {
    await navigate('/');
    const header = document.querySelector('header');
    assert.equal(document.querySelector('h1').textContent, 'Home');
    assert.equal(header.textContent, 'App');

    await navigate('/about');
    assert.equal(document.querySelector('header'), header);
    assert.equal(document.querySelector('h1').textContent, 'About');
    assert.equal(homeStops, 1);
    assert.equal(document.activeElement, document.querySelector('h1'));

    // jsdom does not rewind history.back(). A browser sets the URL, then fires popstate.
    history.replaceState({}, '', '/');
    window.dispatchEvent(new window.PopStateEvent('popstate'));
    await new Promise((resolve) => setTimeout(resolve, 0));
    assert.equal(document.querySelector('h1').textContent, 'Home');
    assert.equal(document.querySelector('header'), header);
  });

  it('can preserve focus and selection in a persistent control while navigating', async () => {
    await navigate('/');
    const input = document.createElement('input');
    input.value = 'search words';
    document.querySelector('header').append(input);
    input.focus(); input.setSelectionRange(2, 5);
    await navigate('/about?q=search', { focus: false });
    assert.equal(document.activeElement, input);
    assert.equal(input.selectionStart, 2);
    assert.equal(input.selectionEnd, 5);
    assert.equal(document.querySelector('h1').textContent, 'About');
    await navigate('/');
    assert.equal(document.activeElement, document.querySelector('h1'), 'normal navigation still focuses the new heading');
  });

  it('shows a 404 inside the layout for an unknown path', async () => {
    await navigate('/missing');
    assert.equal(document.querySelector('header').textContent, 'App');
    assert.match(document.querySelector('main').textContent, /404/);
  });

  it('preserves an opted-in outlet for layout query changes, including history navigation', async () => {
    await navigate('/');
    document.querySelector('[x-outlet]').setAttribute('x-preserve-query', 'search');
    const detail = document.querySelector('.name');
    detail.value = 'Retained draft';
    detail.parentElement.scrollTop = 120;
    detail.focus();

    for (const path of ['/?search=', '/?search=words', '/']) {
      await navigate(path);
      assert.equal(document.querySelector('.name'), detail);
      assert.equal(detail.value, 'Retained draft');
      assert.equal(detail.parentElement.scrollTop, 120);
      assert.equal(document.activeElement, detail);
      assert.equal(homeStops, 0);
    }
    history.replaceState({}, '', '/?search=words');
    window.dispatchEvent(new window.PopStateEvent('popstate'));
    await new Promise(resolve => setTimeout(resolve, 0));
    assert.equal(document.querySelector('.name'), detail);

    await navigate('/?post=another');
    assert.notEqual(document.querySelector('.name'), detail, 'detail query changes still render');
    assert.equal(homeStops, 1);
    await navigate('/about?search=words');
    assert.equal(document.querySelector('h1').textContent, 'About', 'detail route changes still render');
    await navigate('/missing');
    await navigate('/about?search=more');
    assert.equal(document.querySelector('h1').textContent, 'About', 'returning from a 404 renders the detail again');
  });

  it('lets a later navigation replace one that is still in a guard', async () => {
    resetRoutes();
    let release = () => {};
    const Slow = defineSfc({ template: '<h1>Slow</h1>' });
    defineRoute({
      path: '/',
      component: Layout,
      children: [
        { path: '', component: Home },
        { path: 'slow', component: Slow, guards: { beforeEnter: () => new Promise((resolve) => { release = resolve; }) } },
        { path: 'about', component: About }
      ]
    });
    const first = navigate('/slow');
    const second = navigate('/about');
    release();
    await first;
    await second;
    assert.equal(document.querySelector('h1').textContent, 'About');
  });
});
