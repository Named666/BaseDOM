import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseComponent } from '../parser.js';
import { renderServerTemplate, resolveSfcScriptSrc, INLINE_SCRIPT_ERROR } from '../sfc.js';
import { signal } from '../state.js';

describe('SFC loading trust boundary', () => {
  it('runs trusted inline setup without exposing runtime helpers on window', async () => {
    const Counter = await parseComponent(`
      <template><button @click="increment">{{ count }}</button></template>
      <script setup>
        const [count, setCount] = signal(0);
        function increment() { setCount(count() + 1); }
      </script>
    `);
    const first = Counter();
    const second = Counter();
    assert.equal(first.textContent, '0');
    first.querySelector('button').click();
    assert.equal(first.textContent, '1');
    assert.equal(second.textContent, '0');
    assert.equal(window.signal, undefined);
  });

  it('resolves imports from inline setup relative to the SFC URL', async () => {
    const Counter = await parseComponent(`
      <template><p>{{ value }}</p></template>
      <script setup>
        import { signal } from './state.js'
        const [value] = signal('loaded');
      </script>
    `, { baseUrl: new URL('../component.html', import.meta.url).href });
    assert.equal(Counter().textContent, 'loaded');
  });

  it('resolves same-directory script modules and blocks remote script URLs', () => {
    const base = 'http://127.0.0.1:4173/components/Counter.html';
    assert.equal(resolveSfcScriptSrc('./counter.setup.js', base), 'http://127.0.0.1:4173/components/counter.setup.js');
    assert.throws(() => resolveSfcScriptSrc('data:text/javascript,alert(1)', base));
    assert.throws(() => resolveSfcScriptSrc('blob:http://127.0.0.1/id', base));
    assert.throws(() => resolveSfcScriptSrc('//evil.example/a.js', base));
    assert.throws(() => resolveSfcScriptSrc('https://evil.example/a.js', base));
    assert.throws(() => resolveSfcScriptSrc('../secret.js', base));
  });

  it('rejects inline scripts that are not setup blocks', async () => {
    await assert.rejects(
      () => parseComponent('<template><p>content</p></template><script>window.ran = true;</script>'),
      (error) => error.message === INLINE_SCRIPT_ERROR
    );
  });

  it('renders server HTML with the supplied context and does not keep script or handlers', () => {
    const [name, setName] = signal('A&B<C>');
    const el = renderServerTemplate(`
      <script>alert(1)</script>
      <button type="button" onclick="alert(2)" @click="increment">{{ name }}</button>
      <a href="javascript:alert(3)">bad</a>
    `, {
      name,
      increment: () => setName('ok')
    });
    assert.equal(el.querySelector('script'), null);
    assert.equal(el.querySelector('button').textContent, 'A&B<C>');
    assert.equal(el.querySelector('button').hasAttribute('onclick'), false);
    assert.equal(el.querySelector('a').hasAttribute('href'), false);
    el.querySelector('button').click();
    assert.equal(name(), 'ok');
    assert.equal(el.querySelector('button').textContent, 'ok');
  });
});
