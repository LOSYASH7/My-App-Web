import { useEffect, useState } from 'react';
import PoseGame from './components/PoseGame';
import { STRINGS, detectLang, type Lang } from './game/i18n';

export default function App() {
  const [lang, setLang] = useState<Lang>(detectLang);
  const t = STRINGS[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = `${t.title} · ${lang === 'ru' ? 'фитнес-игра' : 'webcam fitness game'}`;
    localStorage.setItem('lang', lang);
  }, [lang, t.title]);

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <img src="/favicon.svg" alt="" width={36} height={36} />
          <div>
            <h1>{t.title}</h1>
            <p>{t.subtitle}</p>
          </div>
        </div>
        <div className="lang" role="group" aria-label="Language">
          {(['ru', 'en'] as const).map((code) => (
            <button
              key={code}
              className={code === lang ? 'is-active' : ''}
              onClick={() => setLang(code)}
              aria-pressed={code === lang}
            >
              {code.toUpperCase()}
            </button>
          ))}
        </div>
      </header>

      <main>
        <PoseGame t={t} />

        <section className="howto">
          <h2>{t.howTo}</h2>
          <ol>
            {t.howToSteps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </section>
      </main>

      <footer className="footer">
        React · TypeScript ·{' '}
        <a href="https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker">
          MediaPipe Pose
        </a>
      </footer>
    </div>
  );
}
