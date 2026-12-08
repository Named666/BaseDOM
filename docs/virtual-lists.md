# Virtual lists

Import `basedom/virtual` once to register the optional vanilla JavaScript
adapter for `@tanstack/virtual-core`. Other BaseDOM apps do not load it.

```js
import 'basedom/virtual';
```

```html
<div style="height:600px;overflow:auto">
  <article x-virtual="post in posts()" x-key="post.id" x-virtual-estimate="240">
    {{ post.content }}
  </article>
</div>
```

The immediate parent must be a vertically scrolling element with a constrained
height. Use unique, stable keys. The optional estimate is the row height in
pixels; the default is 240. Rows are measured with TanStack's ResizeObserver
support, including subsequent image loads and expanded content. Five extra rows
are rendered on each side. Use padding inside rows instead of external margins.

Rows leaving the viewport are unmounted and their reactive owners disposed.
Store state that must survive scrolling outside the row component. Focused rows
and rows containing a `[role="dialog"]` stay mounted while scrolling. Rows use
normal document flow so fixed dialogs retain their viewport positioning.

Virtualization operates on rows: a single row containing thousands of replies
still renders all those replies. Browser find and assistive technology can only
inspect mounted content; provide search or a separate full-content view when
needed.
