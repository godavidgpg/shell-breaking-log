/**
 * The game's heroes walking along a ground line. Decorative: hidden from screen readers.
 * The picture is public/media/heroes.png, made by scripts/make-hero-strip.mjs (28×28 cells, two walking frames).
 */
const HEROES = 20; // cells in heroes.png

export function Parade() {
  const row = Array.from({ length: HEROES }, (_, n) => n);
  return (
    <div className="parade" aria-hidden="true">
      <div className="parade__track">
        {/* two copies, so the loop has no seam */}
        {[0, 1].map((copy) =>
          row.map((n) => <i key={`${copy}-${n}`} style={{ "--n": n } as React.CSSProperties} />),
        )}
      </div>
    </div>
  );
}
