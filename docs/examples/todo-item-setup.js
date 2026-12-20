import { defineProps, emit } from 'basedom';

export default function setup() {
  const props = defineProps({
    id: { required: true },
    title: { required: true },
    done: { default: false }
  });

  function toggle() {
    emit('toggle', props.id());
  }

  function remove() {
    emit('remove', props.id());
  }

  return { id: props.id, title: props.title, done: props.done, toggle, remove };
}
