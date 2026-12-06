import * as state from './state.js';

// Expose signals and helpers globally
window.signal = state.signal;
window.computed = state.computed;
window.effect = state.effect;
// Add any other exports you need globally


import { initialize, renderRoute } from './render.js';
import { startRouter } from './router.js';
// Import and register directives
import './directives.js';
export function startApp(rootSelector = '#app') {
    async function doStart() {
        startRouter();
        // Compose the initial route before attaching the root render effect.
        initialize(rootSelector, { deferRender: true });
        await renderRoute(location.pathname + location.search);
        initialize(rootSelector);
        try {
            const nav = await import('./navigation.js');
            if (nav && typeof nav.setCurrentRoute === 'function') {
                nav.setCurrentRoute(location.pathname + location.search);
            }
        } catch (e) {
            devWarn('Failed to set initial currentRoute', e);
        }
    }
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', doStart, { once: true });
    } else {
        doStart();
    }
}

// re-export anything else you need…
export * from './navigation.js';
export * from './components.js';
export * from './state.js';
export * from './html.js';
export * from './render.js';
export * from './router.js';
export * from './parser.js';
export * from './registry.js';
export * from './lifecycle.js';
export * from './paths.js';

// Development mode flag
export const DEV_MODE = true;

export function devWarn(message, node) {
    if (DEV_MODE) console.warn(`[BaseDOM]: ${message}`, node);
}

if (DEV_MODE) {
    devWarn('Development mode is enabled', document.body);
    window.devWarn = devWarn;
} else {
    window.devWarn = () => {};
}
