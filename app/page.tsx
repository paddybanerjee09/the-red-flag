const examples = [
  { name: "The Window Lurker", score: 73, line: "Satire signal · Suspiciously cinematic lighting" },
  { name: "The Tripod Diplomat", score: 41, line: "Satire signal · Excessive shoulder symmetry" },
];

export default function Home() {
  return (
    <>
      <main>
        <header>
          <p className="eyebrow">Photo satire</p>
          <h1>The Red Flag</h1>
          <p>An absurd scoring system for photos that look a little too dramatic.</p>
        </header>
        <section aria-labelledby="presets">
          <h2 id="presets">Fictional presets</h2>
          <div className="grid">
            {examples.map(({ name, score, line }) => (
              <article key={name}>
                <h3>{name}</h3>
                <p className="result"><strong>{score}%</strong> Fictional verdict</p>
                <p>{line}</p>
              </article>
            ))}
          </div>
        </section>
        <section id="satire" aria-labelledby="why">
          <h2 id="why">Why this is satire</h2>
          <p>A photo captures a moment. Lighting, camera angle, expression, and pose can change how that moment looks. Whether someone cheats depends on their choices. A photo can’t tell you what they’ll choose.</p>
        </section>
      </main>
      <footer><a href="#satire">Why appearance can’t predict cheating</a></footer>
    </>
  );
}
