import './Quests.css'
import './Settings.css'
import './Account.css'

import { useT } from '../context/GameContext'


const SECTIONS = [
  [
    'Without an account',
    'Your game is stored only in this browser. The people behind HabitQuest cannot see it.',
  ],
  [
    'With an account',
    'We store your email address and your game: player name, quests, campaigns, rewards, history, XP and gold. If you turn on reminders, we also store the time, your time zone and the notification address of your device.',
  ],
  [
    'What friends see',
    'Your player name, character, level, streak and XP of this week. Never your email or your quests.',
  ],
  [
    'Where it is stored',
    'On servers of Supabase in Mumbai, India. The website runs on Vercel. Fonts come from Google Fonts, and notifications go through Google, Apple, Microsoft or Mozilla.',
  ],
  [
    'What we do not do',
    'No ads, no tracking, and your data is never sold.',
  ],
  [
    'Delete your data',
    'Open Account and tap Delete my account. Your data is removed from the live database at once. The copy in your browser goes away with Settings, Reset everything.',
  ],
]


function Privacy() {
  const t = useT()

  return (
    <div className="settings-page">

      <div className="page-header">
        <div>
          <p className="eyebrow">HABITQUEST</p>
          <h1>{t('Privacy')}</h1>
          <p className="page-subtitle">
            {t('Last changed: 28 December 2026')}
          </p>
        </div>
      </div>

      {SECTIONS.map(([title, text]) => (
        <section key={title} className="settings-card">
          <h2>{t(title)}</h2>
          <p>{t(text)}</p>
        </section>
      ))}

      <section className="settings-card">
        <h2>{t('Questions')}</h2>
        <p>
          <a
            className="text-link"
            href="https://github.com/Amanulla4/habitquest/issues"
            target="_blank"
            rel="noreferrer"
          >
            {t('Ask on GitHub')}
          </a>
        </p>
      </section>

    </div>
  )
}


export default Privacy
