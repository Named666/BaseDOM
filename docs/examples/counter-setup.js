import { computed, signal } from 'basedom';

export default function setup() {
  const [count, setCount] = signal(0);
  const [step, setStep] = signal(1);
  const doubled = computed(() => count() * 2);

  function amount() {
    return Number(step()) > 0 ? Number(step()) : 1;
  }

  function increment() {
    setCount(value => value + amount());
  }

  function decrement() {
    setCount(value => value - amount());
  }

  function reset() {
    setCount(0);
  }

  return { count, setCount, step, setStep, doubled, increment, decrement, reset };
}
