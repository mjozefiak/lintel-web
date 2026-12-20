/**
 * Text that a demo shows character by character. It is split on the server and fully visible, so it can
 * be read without JavaScript; a demo hides and shows the `.c` spans with the class `h`, which changes the
 * opacity only. Assistive technology gets the whole text instead of single letters.
 */
export function SplitText({ text }: { text: string }) {
  return (
    <>
      <span className="sr">{text}</span>
      <span aria-hidden="true">
        {Array.from(text, (character, i) => (
          <span key={i} className="c">
            {character}
          </span>
        ))}
      </span>
    </>
  );
}
