/** A line whose words come in one after another, out of a slight blur, once `on`. See globals.css. */
export function Words({ text, on }: { text: string; on: boolean }) {
  return (
    <span className="words" data-on={on}>
      {text.split(" ").map((word, i) => (
        <span key={i} style={{ "--i": i } as React.CSSProperties}>
          {i > 0 && "\u00a0"}
          {word}
        </span>
      ))}
    </span>
  );
}
