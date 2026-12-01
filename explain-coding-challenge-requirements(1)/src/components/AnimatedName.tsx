const words = [
  { text: "Urooj", className: "name-word" },
  { text: "Ahmad", className: "name-word name-word-gradient" },
];

export default function AnimatedName() {
  let index = 0;
  return (
    <h1 className="hero-name" aria-label="Urooj Ahmad">
      {words.map((word) => (
        <span className={word.className} key={word.text} aria-hidden="true">
          {word.text.split("").map((char) => {
            const i = index++;
            return (
              <span className="char" style={{ ["--i" as string]: i }} key={`${char}-${i}`}>
                <span className="char-float">
                  <span className="char-face">{char}</span>
                </span>
              </span>
            );
          })}
        </span>
      ))}
      <span className="name-beam" aria-hidden="true" />
    </h1>
  );
}
