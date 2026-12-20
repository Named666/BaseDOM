import 'basedom/fetch';
import { signal } from 'basedom';

export default function setup() {
  const [fragmentCount, setFragmentCount] = signal(0);
  function incrementFragment() {
    setFragmentCount(value => value + 1);
  }
  return { fragmentCount, incrementFragment };
}
