import { computed, signal } from 'basedom';

const planNames = { starter: 'Starter', team: 'Team', studio: 'Studio' };
const topicNames = { dashboard: 'Dashboard', content: 'Content site', tool: 'Browser tool' };

export default function setup() {
  const [name, setName] = signal('');
  const [email, setEmail] = signal('');
  const [plan, setPlan] = signal('starter');
  const [topic, setTopic] = signal('dashboard');
  const [seats, setSeats] = signal(1);
  const [updates, setUpdates] = signal(false);
  const [error, setError] = signal('');
  const [submitted, setSubmitted] = signal(false);
  const planLabel = computed(() => planNames[plan()]);
  const topicLabel = computed(() => topicNames[topic()]);

  function submit(event) {
    event.preventDefault();
    if (!name().trim()) return setError('Add your name to continue.');
    if (!/^\S+@\S+\.\S+$/.test(email())) return setError('Enter a valid email address.');
    if (!Number.isInteger(seats()) || seats() < 1 || seats() > 50) return setError('Choose between 1 and 50 seats.');
    setError('');
    setSubmitted(true);
  }

  function editAgain() {
    setSubmitted(false);
  }

  return { name, setName, email, setEmail, plan, setPlan, topic, setTopic, seats, setSeats, updates, setUpdates, error, submitted, planLabel, topicLabel, submit, editAgain };
}
