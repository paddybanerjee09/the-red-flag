import Image from "next/image";

export default function Home() {
  return (
    <main>
      <header>
        <h1>
          <Image
            src="/assets/the-red-flag.png"
            alt="The Red Flag. Don't get your hopes up."
            width={1254}
            height={1254}
            sizes="(max-width: 600px) 100vw, 560px"
            priority
          />
        </h1>
        <button type="button" disabled>
          Have suspicions?
        </button>
      </header>

      <section aria-label="About The Red Flag">
        <p>
          Dating apps let you filter by age, height, distance, and occupation, but
          not what really matters: Loyalty. AI can now tell you if your partner
          is looking elsewhere online, but can it tell you in advance?
        </p>
        <p>
          Yes it can. The Red Flag uses advanced computer vision to estimate the
          likelihood of infidelity using photos of your intended subject, whether
          it be a prospective partner, or even yourself. Our model evaluates
          facial features and posture, controlling for lighting and angles, to
          give an insight into the psychology of the person behind the lens. We
          run a 2-step inference analysis, using research from the DSM-5 and other
          reputable sources to see what traits correlate with pro/anti cheating
          behaviours along with what physical indicators can predict them.
        </p>
        <p>Mirror selfies are assessed against a separate baseline.</p>
      </section>

      {/* Keep the original red ink and turn the neutral lettering white. */}
      <svg width="0" height="0" aria-hidden="true">
        <filter id="dark-logo" colorInterpolationFilters="sRGB">
          <feColorMatrix
            result="red"
            values="1 0 0 0 0
                    0 1 0 0 0
                    0 0 1 0 0
                    3 -3 0 0 0"
          />
          <feColorMatrix
            in="SourceGraphic"
            result="white"
            values="0 0 0 0 1
                    0 0 0 0 1
                    0 0 0 0 1
                    -1.3 0 0 0 1.25"
          />
          <feComposite in="red" in2="white" operator="over" />
        </filter>
      </svg>
    </main>
  );
}
