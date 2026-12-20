export default function setup() {
  return {
    guides: [
      { href: './getting-started.html', kicker: '01 · SETUP', title: 'Getting started', description: 'Create an app, load components without a build, and understand the starter project.' },
      { href: './reactivity.html', kicker: '02 · STATE', title: 'Signals and effects', description: 'Choose between signals, computed values, effects, watchers, and structured stores.' },
      { href: './templates.html', kicker: '03 · MARKUP', title: 'Templates and directives', description: 'Bind DOM events and attributes, control lists, and understand the expression language.' },
      { href: './components.html', kicker: '04 · COMPOSITION', title: 'Components', description: 'Pass reactive props, emit events, fill slots, and clean up component work.' },
      { href: './routing.html', kicker: '05 · NAVIGATION', title: 'Routing', description: 'Keep layouts mounted while routes change and load data before rendering screens.' },
      { href: './async.html', kicker: '06 · DATA', title: 'Async data and server HTML', description: 'Coordinate resources, cancel stale requests, and swap safe server fragments.' },
      { href: './api.html', kicker: '07 · REFERENCE', title: 'API reference', description: 'Find the exported functions and the job each one does.' },
      { href: './deployment.html', kicker: '08 · PUBLISHING', title: 'Deploying', description: 'Publish a no-build app to GitHub Pages and plan browser module URLs.' },
      { href: './troubleshooting.html', kicker: '09 · DEBUGGING', title: 'Troubleshooting', description: 'Track down import, component, directive, binding, and route errors.' }
    ]
  };
}
