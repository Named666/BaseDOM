import 'basedom/virtual';

export default function setup() {
  const categories = ['Signals', 'Components', 'Routing', 'Templates', 'Resources'];
  const posts = Array.from({ length: 600 }, (_, index) => {
    const number = index + 1;
    return {
      id: `note-${number}`,
      number: String(number).padStart(3, '0'),
      title: `A practical note about BaseDOM ${number}`,
      summary: `A compact example row describing a browser UI pattern. Record ${number} stays keyed while the viewport moves.`,
      category: categories[index % categories.length]
    };
  });
  return { posts };
}
