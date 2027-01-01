// Attar (perfume oil) and sprays are never shown in one list. The server says which is which
// (is_spray, kept in the database on each collection).
export const SEGMENTS = [
  { id: 'spray', title: 'Perfume Sprays', test: (p) => Boolean(p.is_spray) },
  { id: 'attar', title: 'Attar', test: (p) => !p.is_spray }
];

// Splits a list in two and draws each part under its own heading. Empty parts are left out.
export default function Segments({ items, children, as: Title = 'h3', max }) {
  return SEGMENTS.map(({ id, title, test }) => {
    const own = items.filter(test).slice(0, max);
    if (own.length === 0) return null;
    return (
      <section key={id} className={`segment segment-${id}`}>
        <Title className="segment-title">{title}</Title>
        {children(own)}
      </section>
    );
  });
}
