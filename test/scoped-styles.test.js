import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createComponent, mount, retargetScopedStyle, scopeCss, unmount } from '../components.js';
import { defineSfc } from '../sfc.js';

function scopedSelector(selector) {
  const style = document.createElement('style');
  style.textContent = scopeCss(`${selector} { padding: 7px; }`, 'x-test-scope');
  document.head.appendChild(style);
  const result = style.sheet.cssRules[0].selectorText;
  style.remove();
  return result;
}

describe('scoped styles', () => {
  it('matches a single template root and selectors starting at that root', () => {
    const View = defineSfc({
      template: '<div class="welcome-panel"><h1>Welcome</h1><p>Text</p></div>',
      styles: '.welcome-panel { padding: 36px 18px; } .welcome-panel h1 { font-size: 26px; } .welcome-panel > p { line-height: 1.7; }'
    });
    const root = View();
    document.body.appendChild(root);
    try {
      assert.equal(getComputedStyle(root).padding, '36px 18px');
      assert.equal(getComputedStyle(root.querySelector('h1')).fontSize, '26px');
      assert.equal(getComputedStyle(root.querySelector('p')).lineHeight, '1.7');
    } finally {
      root.remove();
    }
  });

  it('also matches descendants when the component has a wrapper', () => {
    const View = defineSfc({
      template: '<h1>Welcome</h1><p class="welcome-text">Text</p>',
      styles: '.welcome-text { padding: 13px; }'
    });
    const root = View();
    document.body.appendChild(root);
    try {
      assert.equal(getComputedStyle(root.querySelector('p')).padding, '13px');
      assert.equal(getComputedStyle(root).padding, '');
    } finally {
      root.remove();
    }
  });

  it('keeps & on the component root when mounted in an outlet', () => {
    const View = defineSfc({
      template: '<div class="welcome-panel"><h1>Welcome</h1></div>',
      styles: '& { padding: 19px; } & > h1 { font-size: 27px; }'
    });
    const outlet = document.createElement('main');
    outlet.setAttribute('x-outlet', '');
    document.body.appendChild(outlet);
    try {
      const root = mount(View, outlet);
      assert.equal(getComputedStyle(root).padding, '19px');
      assert.equal(getComputedStyle(root.querySelector('h1')).fontSize, '27px');
      assert.equal(getComputedStyle(outlet).padding, '');
      assert.equal(outlet.querySelector('.welcome-panel'), root);
    } finally {
      unmount(outlet);
      outlet.remove();
    }
  });

  it('handles compound selectors and commas within attributes and pseudo-classes', () => {
    const host = document.createElement('main');
    host.innerHTML = '<section class="welcome-panel x-test-scope" data-label="a, b"><h1>Welcome</h1></section><h1>Outside</h1>';
    const root = host.firstElementChild;
    for (const selector of ['section.welcome-panel', '[data-label="a, b"]', ':is(.welcome-panel, .other) > h1', '[data-label="a, b"] h1', '/* Root styles */ .welcome-panel']) {
      const scoped = scopedSelector(selector);
      const target = selector.includes('h1') ? root.firstElementChild : root;
      assert.ok(target.matches(scoped), scoped);
      assert.equal(host.lastElementChild.matches(scoped), false, scoped);
    }
  });

  it('places slot exclusions before pseudo-elements', () => {
    const scoped = scopedSelector('.welcome-panel::before');
    assert.ok(scoped.includes('.x-test-scope:is(.welcome-panel):not([data-basedom-slot]):not([data-basedom-slot] *)::before'));
    assert.equal(scoped.includes('::before:not('), false);
  });

  it('does not let a root sibling selector match outside the component', () => {
    const host = document.createElement('main');
    host.innerHTML = '<section class="welcome-panel x-test-scope"><div class="welcome-panel"></div><p>Inside</p></section><p>Outside</p>';
    for (const selector of ['.welcome-panel + p', '.welcome-panel ~ p']) {
      const scoped = scopedSelector(selector);
      assert.ok(host.firstElementChild.lastElementChild.matches(scoped), scoped);
      assert.equal(host.lastElementChild.matches(scoped), false, scoped);
    }
  });

  it('continues to exclude slotted elements and their descendants', () => {
    const host = document.createElement('main');
    host.innerHTML = '<section class="welcome-panel x-test-scope"><p>Own</p><p data-basedom-slot>Slotted</p><div data-basedom-slot><p>Nested slot</p></div></section>';
    const scoped = scopedSelector('.welcome-panel p');
    const paragraphs = host.querySelectorAll('p');
    assert.ok(paragraphs[0].matches(scoped));
    assert.equal(paragraphs[1].matches(scoped), false);
    assert.equal(paragraphs[2].matches(scoped), false);
  });

  it('uses the same root scoping for programmatic components and style updates', () => {
    const root = createComponent('div', { attrs: { class: 'style-card' }, styles: '.style-card { padding: 11px; }' });
    document.body.appendChild(root);
    try {
      assert.equal(getComputedStyle(root).padding, '11px');
      const scopeClass = [...root.classList].find(name => name.startsWith('x-'));
      retargetScopedStyle(scopeClass, '.style-card { padding: 23px; }');
      assert.equal(getComputedStyle(root).padding, '23px');
      assert.ok(root.classList.contains(scopeClass));
    } finally {
      root.remove();
    }
  });
});
