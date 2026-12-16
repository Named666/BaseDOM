// Optional vanilla DOM adapter for TanStack Virtual. Import 'basedom/virtual'.
import { Virtualizer, observeElementRect, observeElementOffset, elementScroll, defaultRangeExtractor } from '@tanstack/virtual-core';
import { registerDirective } from './parser.js';
import { evaluateExpression } from './expression.js';
import { signal, effect, untrack, createOwner, runWithOwner, disposeOwner, getCurrentOwner } from 'basedom/state.js';
import { callOnMountRecursive, callOnUnmountRecursive } from './lifecycle.js';

registerDirective('x-virtual', {
  controlFlow: true,
  handle({ node, context, parseNode }) {
    if (!node.hasAttribute?.('x-virtual')) return null;
    const match = node.getAttribute('x-virtual').match(/^(\w+)\s+in\s+(.+)$/);
    if (!match) throw new Error('x-virtual expects "item in items()"');
    const [, name, expression] = match;
    const keyExpression = node.getAttribute('x-key');
    if (!keyExpression) throw new Error('x-virtual requires x-key');
    const template = node.cloneNode(true);
    template.removeAttribute('x-virtual-estimate');
    template.removeAttribute('x-virtual');
    template.removeAttribute('x-key');
    const host = document.createElement('div');
    host.style.cssText = 'display:block;position:relative;flex-shrink:0';
    const before = document.createElement('div');
    const after = document.createElement('div');
    for (const spacer of [before, after]) spacer.setAttribute('aria-hidden', 'true');
    host.append(before, after);
    const rows = new Map();
    const parentOwner = getCurrentOwner();
    let items = [], keys = [], virtualizer, stop, cleanup, frame, disposed = false;
    const schedule = () => {
      if (!frame && !disposed) frame = window.requestAnimationFrame(() => {
        frame = null;
        untrack(render);
      });
    };
    function drop(key, row) {
      callOnUnmountRecursive(row.el);
      row.el.remove();
      row.gap.remove();
      disposeOwner(row.owner);
      rows.delete(key);
    }
    function render() {
      if (!virtualizer || disposed) return;
      // A cached view hidden by x-show has no viewport. Keep its mounted rows
      // instead of treating the temporary zero-size range as an empty list.
      if (typeof host.checkVisibility === 'function' && !host.checkVisibility()) return;
      for (let ancestor = host; ancestor; ancestor = ancestor.parentElement) {
        if (ancestor.hidden || ancestor.style.display === 'none') return;
      }
      const scroller = host.parentElement;
      const margin = host.getBoundingClientRect().top - scroller.getBoundingClientRect().top - scroller.clientTop + scroller.scrollTop;
      if (margin !== virtualizer.options.scrollMargin) {
        virtualizer.setOptions({ ...virtualizer.options, scrollMargin: margin });
      }
      const visible = virtualizer.getVirtualItems();
      // ResizeObserver can still report the hidden viewport for one frame
      // after x-show reveals it. Wait for its range before dropping rows.
      if (items.length && !visible.length) return;
      const keep = new Set(visible.map(item => item.key));
      for (const [key, row] of rows) if (!keep.has(key)) drop(key, row);
      virtualizer.measureElement(null);
      const focused = document.activeElement;
      let cursor = before;
      let previousEnd;
      for (const item of visible) {
        let row = rows.get(item.key);
        if (!row) {
          const owner = runWithOwner(parentOwner, createOwner);
          const [get, set] = signal(items[item.index]);
          const el = runWithOwner(owner, () => parseNode(template.cloneNode(true), { ...context, [name]: get }));
          const gap = document.createElement('div');
          gap.setAttribute('aria-hidden', 'true');
          row = { owner, el, set, gap };
          rows.set(item.key, row);
        }
        row.set(items[item.index]);
        row.el.setAttribute('data-index', item.index);
        row.gap.style.height = `${previousEnd === undefined ? 0 : Math.max(0, item.start - previousEnd)}px`;
        if (cursor.nextSibling !== row.gap) host.insertBefore(row.gap, cursor.nextSibling);
        if (row.gap.nextSibling !== row.el) host.insertBefore(row.el, row.gap.nextSibling);
        previousEnd = item.end;
        cursor = row.el;
        if (!row.el.__mounted) callOnMountRecursive(row.el);
        virtualizer.measureElement(row.el);
      }
      if (focused && focused !== document.activeElement && focused.isConnected) focused.focus({ preventScroll: true });
      before.style.height = `${Math.max(0, (visible[0]?.start || 0) - virtualizer.options.scrollMargin)}px`;
      after.style.height = `${Math.max(0, virtualizer.getTotalSize() - (visible.length ? visible.at(-1).end - virtualizer.options.scrollMargin : 0))}px`;
    }
    host.__onMount = () => {
      virtualizer = new Virtualizer({
        count: 0, getScrollElement: () => host.parentElement,
        scrollMargin: host.getBoundingClientRect().top - host.parentElement.getBoundingClientRect().top - host.parentElement.clientTop + host.parentElement.scrollTop,
        estimateSize: () => Number(node.getAttribute('x-virtual-estimate')) || 240,
        overscan: 5, getItemKey: index => keys[index],
        observeElementRect, observeElementOffset, scrollToFn: elementScroll,
        onChange: schedule,
        // Keep the active row and open dialogs mounted while scrolling.
        rangeExtractor(range) {
          const indices = new Set(defaultRangeExtractor(range));
          for (const [key, row] of rows) {
            if (row.el.contains(document.activeElement) || row.el.querySelector('[role="dialog"]')) {
              const index = keys.indexOf(key);
              if (index >= 0) indices.add(index);
            }
          }
          return [...indices].sort((a, b) => a - b);
        }
      });
      cleanup = virtualizer._didMount();
      stop = effect(() => {
        items = evaluateExpression(expression, context) || [];
        keys = items.map(item => evaluateExpression(keyExpression, { ...context, [name]: signal(item)[0] }));
        if (new Set(keys).size !== keys.length) throw new Error('x-virtual keys must be unique');
        untrack(() => {
          virtualizer.setOptions({ ...virtualizer.options, count: items.length, getItemKey: index => keys[index] });
          virtualizer._willUpdate();
          schedule();
        });
      });
    };
    host.__onUnmount = () => {
      disposed = true;
      if (frame) window.cancelAnimationFrame(frame);
      stop?.();
      cleanup?.();
      for (const [key, row] of rows) drop(key, row);
    };
    return host;
  }
});
