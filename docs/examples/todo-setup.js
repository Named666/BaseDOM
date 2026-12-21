import { computed, signal } from 'basedom';

let nextId = 4;
const [items, setItems] = signal([
  { id: '1', title: 'Add a signal', done: true },
  { id: '2', title: 'Connect a template', done: false },
  { id: '3', title: 'Build something useful', done: false }
]);

export default function setup() {
  const [draft, setDraft] = signal('');
  const [error, setError] = signal('');
  const [filter, setFilter] = signal('all');
  const visible = computed(() => {
    const list = items();
    if (filter() === 'open') return list.filter(todo => !todo.done);
    if (filter() === 'done') return list.filter(todo => todo.done);
    return list;
  });
  const remaining = computed(() => items().filter(todo => !todo.done).length);
  const completed = computed(() => items().filter(todo => todo.done).length);

  function addTodo(event) {
    event.preventDefault();
    const title = draft().trim();
    if (!title) {
      setError('Write a task first.');
      return;
    }
    setItems([...items(), { id: String(nextId++), title, done: false }]);
    setDraft('');
    setError('');
  }

  function toggleTodo(id) {
    setItems(items().map(todo => todo.id === id ? { ...todo, done: !todo.done } : todo));
  }

  function removeTodo(id) {
    setItems(items().filter(todo => todo.id !== id));
  }

  function clearCompleted() {
    setItems(items().filter(todo => !todo.done));
  }

  return { draft, setDraft, error, filter, setFilter, visible, remaining, completed, addTodo, toggleTodo, removeTodo, clearCompleted };
}
