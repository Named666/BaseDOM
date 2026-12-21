export default function setup() {
  return {
    examples: [
      {
        href: './counter.html', icon: '↗', tone: 'tone-blue', level: 'START HERE',
        title: 'Counter', description: 'Signals, computed values, numeric models, and event handlers.',
        tags: ['signal', 'computed', '@click']
      },
      {
        href: './todo.html', icon: '☷', tone: 'tone-red', level: 'COMPONENTS',
        title: 'Todo workspace', description: 'A keyed list with filters, child props, slots, and emitted events.',
        tags: ['x-for', 'x-key', 'emit']
      },
      {
        href: './forms.html', icon: '▤', tone: 'tone-green', level: 'INPUTS',
        title: 'Reactive form', description: 'Text, radio, select, number, and checkbox bindings with validation.',
        tags: ['x-model', 'signals', 'validation']
      },
      {
        href: './async.html', icon: '⇄', tone: 'tone-purple', level: 'ASYNC',
        title: 'Resource loader', description: 'Loading, ready, error, refresh, and abort-aware source changes.',
        tags: ['createResource', 'AbortSignal']
      },
      {
        href: './fetch.html', icon: '↔', tone: 'tone-blue', level: 'SERVER HTML',
        title: 'Fetch and swap', description: 'Fetch static response fragments, choose a target, and append a second response.',
        tags: ['x-get', 'x-target', 'x-swap']
      },
      {
        href: './virtual.html', icon: '▤', tone: 'tone-orange', level: 'OPTIONAL ADAPTER',
        title: 'Virtual list', description: 'Scroll hundreds of items while only a small window of rows stays mounted.',
        tags: ['x-virtual', 'x-key']
      },
      {
        href: './routing.html', icon: '⌘', tone: 'tone-orange', level: 'NAVIGATION',
        title: 'Nested routing', description: 'Persistent layouts, hash links, route parameters, and route data.',
        tags: ['defineRoute', 'x-link', 'x-outlet']
      }
    ]
  };
}
