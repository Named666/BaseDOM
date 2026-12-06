// components.js
import { effect, untracked } from './state.js';
import {
  attachLifecycleHooks,
  callOnMountRecursive,
  callOnUnmountRecursive,
  replaceContent,
  safeAppendElement
} from './lifecycle.js';

/**
 * Normalize an attribute value into a canonical JS type for application.
 * - Converts string "true"/"false" to booleans.
 * - Leaves functions, objects, booleans, and other values untouched.
 * This is intentionally minimal to avoid changing existing behavior.
 * @param {*} value
 * @returns {*}
 */
export function normalizeAttrValue(value) {
  if (typeof value === 'string') {
    const v = value.trim();
    if (v === 'true') return true;
    if (v === 'false') return false;
  }
  return value;
}

// Utility: Generate a scoped class name from a string
function hashString(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i);
    hash |= 0;
  }
  return 'x-' + Math.abs(hash).toString(36);
}

const injectedStyles = new Set();

/**
 * Applies an attribute to an element, handling reactive values and effects.
 * @param {HTMLElement} el - The element to apply the attribute to.
 * @param {string} key - The attribute name.
 * @param {*} value - The attribute value.
 * @param {Array} effectsToCleanup - Array to collect cleanup functions.
 */
function applyAttribute(el, key, value, effectsToCleanup) {
  value = normalizeAttrValue(value);
  if (key.startsWith('on') && typeof value === 'function') {
    const eventName = key.slice(2).toLowerCase();
    const handlerProp = `__${eventName}_handler`;
    if (el[handlerProp]) el.removeEventListener(eventName, el[handlerProp]);
    el.addEventListener(eventName, value);
    el[handlerProp] = value;
  } else if (key === 'class' && typeof value === 'object') {
    effectsToCleanup.push(effect(() => {
      el.className = Object.entries(value).filter(([, v]) => typeof v === 'function' ? v() : v).map(([k]) => k).join(' ');
    }));
  } else if (key === 'style' && typeof value === 'object') {
    effectsToCleanup.push(effect(() => {
      for (const [styleKey, styleValue] of Object.entries(value)) {
        el.style[styleKey] = typeof styleValue === 'function' ? styleValue() : styleValue;
      }
    }));
  } else if (typeof value === 'function') {
    effectsToCleanup.push(effect(() => {
      const val = value();
      if (typeof val === 'boolean') {
        if (val) el.setAttribute(key, '');
        else el.removeAttribute(key);
      } else {
        el.setAttribute(key, val);
      }
    }));
  } else if (typeof value === 'boolean') {
    if (value) el.setAttribute(key, '');
    else el.removeAttribute(key);
  } else {
    el.setAttribute(key, value);
  }
}

/**
 * Handles scoped CSS styles for a component.
 * @param {string} styles - The CSS styles string.
 * @param {HTMLElement} element - The element to apply styles to.
 */
export function handleScopedStyles(styles, element) {
  if (!styles || typeof styles !== 'string' || !styles.trim()) return;

  const styleHash = hashString(styles);
  if (injectedStyles.has(styleHash)) {
    element.classList.add(styleHash);
    return;
  }

  // Prefix selectors and keyframes
  function prefixSelectors(css, className) {
    // Scope @keyframes names
    const keyframesRegex = /@(?:-webkit-|-moz-|-o-)?keyframes\s+([a-zA-Z0-9_-]+)/g;
    const keyframesNames = [];
    const scopedKeyframesCSS = css.replace(keyframesRegex, (match, name) => {
      const scopedName = `${className}__${name}`;
      keyframesNames.push({ original: name, scoped: scopedName });
      return match.replace(name, scopedName);
    });
    // Remove @keyframes blocks
    const keyframesBlocks = [];
    let tempCss = scopedKeyframesCSS.replace(/@(?:-webkit-|-moz-|-o-)?keyframes[^{]+{[\s\S]*?}}/g, match => {
      keyframesBlocks.push(match);
      return '/*__KEYFRAME_PLACEHOLDER__*/';
    });
    // Replace animation names
    keyframesNames.forEach(({ original, scoped }) => {
      const nameRegex = new RegExp(`\\b${original}\\b`, 'g');
      tempCss = tempCss.replace(nameRegex, scoped);
    });
    // Restore keyframes blocks
    keyframesBlocks.forEach(block => {
      tempCss = tempCss.replace('/*__KEYFRAME_PLACEHOLDER__*/', block);
    });
    css = tempCss;
    // Prefix selectors
    css = css.replace(/(^|\})\s*([^{@}][^{]*)\{/g, (match, brace, selector) => {
      const selectors = selector.split(',').map(sel => {
        sel = sel.trim();
        if (!sel) return '';
        if (sel.startsWith('&')) return `.${className}${sel.substring(1)}`;
        if (sel.startsWith(`.${className}`)) return sel;
        return `.${className} ${sel}`;
      });
      return `${brace} ${selectors.join(', ')}{`;
    });
    // Prefix selectors in @media/@supports
    css = css.replace(/(@media[^{]+{[\s\S]*?})/g, block => {
      return block.replace(/([^{@}][^{]*)\{/g, (match, selector) => {
        const selectors = selector.split(',').map(sel => {
          sel = sel.trim();
          if (!sel) return '';
          if (sel.startsWith('&')) return `.${className}${sel.substring(1)}`;
          if (sel.startsWith(`.${className}`)) return sel;
          return `.${className} ${sel}`;
        });
        return `${selectors.join(', ')}{`;
      });
    });
    return css;
  }
  const scopedCSS = prefixSelectors(styles, styleHash);
  const styleTag = document.createElement('style');
  styleTag.textContent = scopedCSS;
  document.head.appendChild(styleTag);
  injectedStyles.add(styleHash);
  element.classList.add(styleHash);
}

/**
 * Appends a child to an element, handling different types of children.
 * @param {HTMLElement} element - The parent element.
 * @param {*} child - The child to append.
 * @param {Array} effectsToCleanup - Array to collect cleanup functions.
 */
function appendChildToElement(element, child, effectsToCleanup) {
  const toNodes = value => {
    if (typeof value === 'function') return toNodes(value());
    if (Array.isArray(value)) return value.flatMap(toNodes);
    if (value instanceof DocumentFragment) return Array.from(value.childNodes);
    if (value instanceof Node) return [value];
    if (value == null || value === false) return [];
    if (typeof value === 'object' && value.__html != null) {
      const template = document.createElement('template');
      template.innerHTML = value.__html;
      return Array.from(template.content.childNodes);
    }
    return [document.createTextNode(String(value))];
  };
  if (typeof child !== 'function') {
    for (const node of toNodes(child)) element.appendChild(node);
    return;
  }
  const marker = document.createTextNode('');
  element.appendChild(marker);
  let currentNodes = [];
  effectsToCleanup.push(effect(() => {
    const nextNodes = toNodes(child());
    untracked(() => {
      const retained = new Set(nextNodes);
      for (const node of currentNodes) {
        if (!retained.has(node)) {
          if (node.nodeType === Node.ELEMENT_NODE) callOnUnmountRecursive(node);
          if (node.parentNode === element) element.removeChild(node);
        }
      }
      let anchor = marker;
      for (let index = nextNodes.length - 1; index >= 0; index--) {
        const node = nextNodes[index];
        if (node.parentNode !== element || node.nextSibling !== anchor) element.insertBefore(node, anchor);
        anchor = node;
      }
      currentNodes = nextNodes;
      if (element.isConnected) nextNodes.forEach(node => {
        if (node.nodeType === Node.ELEMENT_NODE) callOnMountRecursive(node);
      });
    });
  }));
}

/**
 * Sets up lifecycle hooks for an element with effect cleanup.
 * @param {HTMLElement} element - The element to attach hooks to.
 * @param {Array} effectsToCleanup - Array of effect cleanup functions.
 * @param {Object} hooks - The lifecycle hooks {onMount, onUnmount, onUpdate}.
 */
function setupLifecycleHooks(element, effectsToCleanup, { onMount, onUnmount, onUpdate }) {
  // Compose a single onUnmount that runs effect cleanup then the user-provided onUnmount.
  const effectsCleanup = () => {
    if (effectsToCleanup.length === 0) return;
    effectsToCleanup.forEach(cleanup => cleanup());
    effectsToCleanup.length = 0;
  };

  const composedOnUnmount = (...args) => {
    try { effectsCleanup(); } catch (e) {}
    if (typeof onUnmount === 'function') {
      try { onUnmount(...args); } catch (e) {}
    }
  };

  attachLifecycleHooks(element, {
    onMount,
    onUnmount: composedOnUnmount,
    onUpdate
  });
}

/**
 * Creates an HTML element string with optional scoped CSS.
 *
 * @param {string} tag - The HTML tag name (e.g., 'div', 'p', 'button').
 * @param {string} styles - Scoped CSS styles for the component.
 * @param {object} [options] - Configuration object for the component.
 * @param {object} [options.attrs={}] - HTML attributes for the element.
 * @param {Array|string} [options.children=[]] - Child elements or text content.
 * @param {function} [options.onMount] - Lifecycle hook for when the component is mounted.
 * @param {function} [options.onUnmount] - Lifecycle hook for when the component is unmounted.
 * @param {function} [options.onUpdate] - Lifecycle hook for when the component should update (call triggerUpdate to invoke).
 * @param {function} [options.onSubmit]   – Form submit handler (preventDefault applied).
 * @returns {HTMLElement} The HTML element representation of the component.
 */
export function createComponent(tag, options = {}) {
  // Normalize options
  const opts = typeof options === 'object' && !Array.isArray(options) ? options : { children: options };
  const { attrs = {}, children = [], styles = '', onMount, onUnmount, onUpdate, onSubmit } = opts;
  const element = document.createElement(tag);

  // Merge event handlers from attrs and top-level options
  const allAttrs = { ...attrs };
  for (const key in opts) {
    if (key.startsWith('on') && typeof opts[key] === 'function' && !['onMount', 'onUnmount', 'onUpdate'].includes(key)) {
      allAttrs[key] = opts[key];
    }
  }

  // <form> submit handler
  if (tag === 'form' && typeof onSubmit === 'function') {
    delete allAttrs.onSubmit;
    element.addEventListener('submit', e => {
      e.preventDefault();
      onSubmit(e, element);
    });
  }

  // Attribute application (reactive and static)
  const effectsToCleanup = [];
  Object.entries(allAttrs).forEach(([key, value]) => applyAttribute(element, key, value, effectsToCleanup));

  // Scoped styles
  handleScopedStyles(styles, element);

  // Children
  (Array.isArray(children) ? children : [children]).forEach(child => appendChildToElement(element, child, effectsToCleanup));

  // Unified lifecycle hooks and effect cleanup
  setupLifecycleHooks(element, effectsToCleanup, { onMount, onUnmount, onUpdate });
  return element;
}

/**
 * Renders a component into a container, handling lifecycle cleanup and mounting.
 * @param {Function|HTMLElement|DocumentFragment|string|number} component - The component to render.
 * @param {HTMLElement} container - The container element.
 */
export function renderComponent(component, container) {
  replaceContent(container, null); // Unmount existing content
  if (typeof component === 'function') {
    // Make the renderer reactive: re-run the component function when its
    // reactive dependencies change and update the container accordingly.
    effect(() => {
      untracked(() => replaceContent(container, null));
      const el = component();
      // Mount hooks may read application signals. Only component() should
      // subscribe the container renderer to changes.
      untracked(() => {
        if (el instanceof HTMLElement || el instanceof DocumentFragment) {
          safeAppendElement(container, el);
        } else {
          container.textContent = String(el);
        }
      });
    });
  } else {
    const el = component;
    if (el instanceof HTMLElement || el instanceof DocumentFragment) {
      safeAppendElement(container, el);
    } else {
      container.textContent = String(el);
    }
  }
}
