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
      <header className="masthead">
        <div className="masthead__title">
          <h1>{t.title}</h1>
          <p>{t.subtitle}</p>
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
      </main>
    </div>
  );
}
