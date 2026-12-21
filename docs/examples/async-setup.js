import { createResource, signal } from 'basedom';

const profiles = {
  ada: { initials: 'AL', name: 'Ada Lovelace', role: 'Analyst of the Analytical Engine', bio: 'A curious mind exploring how symbols and instructions can become a general-purpose machine.' },
  grace: { initials: 'GH', name: 'Grace Hopper', role: 'Computer scientist and admiral', bio: 'A practical builder who helped make programming languages more approachable.' },
  linus: { initials: 'LT', name: 'Linus Torvalds', role: 'Software engineer', bio: 'A systems programmer who values direct tools and clear feedback.' }
};

export default function setup() {
  const [selected, setSelected] = signal('ada');
  const resource = createResource(() => selected(), (id, { signal: abortSignal }) => new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      if (id === 'unavailable') reject(new Error('The demo profile service returned a 503 response.'));
      else resolve(profiles[id]);
    }, 700);
    abortSignal.addEventListener('abort', () => {
      clearTimeout(timer);
      const error = new Error('Request aborted');
      error.name = 'AbortError';
      reject(error);
    }, { once: true });
  }));

  function refresh() {
    resource.refetch();
  }

  return { selected, setSelected, resource, refresh };
}
