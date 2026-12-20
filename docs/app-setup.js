import { computed, signal } from 'basedom';

export default function setup() {
  const [demoCount, setDemoCount] = signal(0);
  const [demoMessage, setDemoMessage] = signal('Hello, BaseDOM');
  const doubledCount = computed(() => demoCount() * 2);

  function incrementDemo() {
    setDemoCount(value => value + 1);
  }

  function resetDemo() {
    setDemoCount(0);
  }

  return { demoCount, demoMessage, setDemoMessage, doubledCount, incrementDemo, resetDemo };
}
