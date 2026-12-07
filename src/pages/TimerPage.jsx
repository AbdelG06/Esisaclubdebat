import { useEffect, useState } from 'react'
import { ArrowLeft, Clock3, Menu, Mic2, Pause, Play, RotateCcw, Scale, Shield, Sparkles, X } from 'lucide-react'
import { Logo } from '../components/Logo'

const debateSections = [
  { team: 'government', key: 'gov', speakers: [1, 2, 3], icon: Scale },
  { team: 'opposition', key: 'opp', speakers: [1, 2, 3], icon: Scale },
]

const labels = {
  fr: { home: 'Accueil', debate: 'Le débat', timers: 'Chronos', bureau: 'Notre bureau', back: 'Retour à l’accueil', eyebrow: 'À VOUS DE PRENDRE LA PAROLE', hero: 'Le bon rythme', heroAccent: 'pour chaque voix.', intro: 'Choisissez votre format pour afficher les chronomètres adaptés à votre exercice.', titleLabel: 'Titre de la séance', titlePlaceholder: 'Écrire le titre du débat…', modeLabel: 'CHOISIR UN FORMAT', modeQuestion: 'Quel chrono vous faut-il ?', modeHint: 'Vous pourrez modifier les durées directement dans le chronomètre.', public: 'Public speaking', publicDesc: 'Un chrono individuel pour un discours ou un entraînement.', debateMode: 'Débat', debateDesc: 'Gouvernement, opposition et discours de réponse.', languageLabel: 'LANGUE DU DÉBAT', languageQuestion: 'Choisissez la langue', languageHint: 'Les commandes et les intitulés du chrono seront affichés dans cette langue.', changeMode: 'Changer de mode', workspace: 'Les temps de parole', sixSpeeches: 'Six discours principaux, puis les deux discours de réponse.', team: { government: 'Gouvernement', opposition: 'Opposition' }, teamLabel: 'ÉQUIPE', speaker: 'Orateur', mainSpeech: 'Discours principal', debateEnd: 'FIN DU DÉBAT', reply: 'Discours de réponse', replyTitle: 'Reply speech', replyHint: 'Une synthèse par équipe pour conclure.', protectionTimer: 'Temps de protection', publicWorkspace: 'Votre prise de parole', publicHint: 'Un chrono simple, réglable selon votre exercice.', publicClock: 'Chrono de discours', duration: 'Durée', ended: 'Discours terminé', done: 'Terminé', live: 'En cours', ready: 'Prêt', pause: 'Pause', start: 'Démarrer', reset: 'Réinitialiser', note: 'Chaque chrono est indépendant. Les temps de protection démarrent séparément à 30 secondes.', footer: '© 2026 Debate Club ESISA · Fès, Maroc' },
  en: { home: 'Home', debate: 'Debate', timers: 'Timers', bureau: 'Our team', back: 'Back to home', eyebrow: 'YOUR TURN TO SPEAK', hero: 'The right pace', heroAccent: 'for every voice.', intro: 'Choose a format to display the timers for your exercise.', titleLabel: 'Session title', titlePlaceholder: 'Enter the debate title…', modeLabel: 'CHOOSE A FORMAT', modeQuestion: 'Which timer do you need?', modeHint: 'You can adjust the duration directly in each timer.', public: 'Public speaking', publicDesc: 'A single timer for a speech or practice.', debateMode: 'Debate', debateDesc: 'Government, opposition and reply speeches.', languageLabel: 'DEBATE LANGUAGE', languageQuestion: 'Choose a language', languageHint: 'Timer controls and labels will appear in this language.', changeMode: 'Change mode', workspace: 'Speaking times', sixSpeeches: 'Six main speeches, followed by two reply speeches.', team: { government: 'Government', opposition: 'Opposition' }, teamLabel: 'TEAM', speaker: 'Speaker', mainSpeech: 'Main speech', debateEnd: 'END OF DEBATE', reply: 'Reply speech', replyTitle: 'Reply speech', replyHint: 'One summary speech per team to close.', protectionTimer: 'Protection timer', publicWorkspace: 'Your speech', publicHint: 'A simple timer with an adjustable duration.', publicClock: 'Speech timer', duration: 'Duration', ended: 'Speech finished', done: 'Finished', live: 'Running', ready: 'Ready', pause: 'Pause', start: 'Start', reset: 'Reset', note: 'Each timer runs independently. Protection timers start separately at 30 seconds.', footer: '© 2026 Debate Club ESISA · Fez, Morocco' },
  ar: { home: 'الرئيسية', debate: 'المناظرة', timers: 'المؤقتات', bureau: 'فريقنا', back: 'العودة إلى الرئيسية', eyebrow: 'حان دورك للتحدث', hero: 'الإيقاع المناسب', heroAccent: 'لكل صوت.', intro: 'اختر النمط لعرض المؤقتات المناسبة لتمرينك.', titleLabel: 'عنوان الجلسة', titlePlaceholder: 'اكتب عنوان المناظرة…', modeLabel: 'اختر النمط', modeQuestion: 'ما المؤقت الذي تحتاجه؟', modeHint: 'يمكنك تعديل المدة مباشرة في كل مؤقت.', public: 'الخطابة العامة', publicDesc: 'مؤقت واحد لخطاب أو للتدريب.', debateMode: 'المناظرة', debateDesc: 'الحكومة والمعارضة وخطابات الرد.', languageLabel: 'لغة المناظرة', languageQuestion: 'اختر اللغة', languageHint: 'ستظهر أزرار المؤقت وعناوينه بهذه اللغة.', changeMode: 'تغيير النمط', workspace: 'أوقات التحدث', sixSpeeches: 'ست مداخلات رئيسية، تليها مداخلتا رد.', team: { government: 'الحكومة', opposition: 'المعارضة' }, teamLabel: 'الفريق', speaker: 'المتحدث', mainSpeech: 'المداخلة الرئيسية', debateEnd: 'نهاية المناظرة', reply: 'خطاب الرد', replyTitle: 'خطاب الرد', replyHint: 'مداخلة ختامية لكل فريق.', protectionTimer: 'مؤقت الحماية', publicWorkspace: 'مداخلتك', publicHint: 'مؤقت بسيط بمدة قابلة للتعديل.', publicClock: 'مؤقت الخطاب', duration: 'المدة', ended: 'انتهى الخطاب', done: 'انتهى', live: 'يعمل', ready: 'جاهز', pause: 'إيقاف مؤقت', start: 'ابدأ', reset: 'إعادة ضبط', note: 'كل مؤقت مستقل. تبدأ مؤقتات الحماية بشكل منفصل لمدة 30 ثانية.', footer: '© 2026 نادي المناظرة ESISA · فاس' },
}

function formatTime(total) {
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

function ClockPanel({ title, detail, initialMinutes, compact = false, t }) {
  const [minutes, setMinutes] = useState(initialMinutes)
  const [remaining, setRemaining] = useState(initialMinutes * 60)
  const [running, setRunning] = useState(false)

  useEffect(() => {
    if (!running) return undefined
    const interval = window.setInterval(() => setRemaining((value) => Math.max(0, value - 1)), 1000)
    return () => window.clearInterval(interval)
  }, [running])
  useEffect(() => { if (remaining === 0) setRunning(false) }, [remaining])

  const setDuration = (value) => {
    const next = Math.min(120, Math.max(1, Number(value) || 1))
    setMinutes(next)
    setRemaining(next * 60)
    setRunning(false)
  }
  return <article className={`clock-panel ${compact ? 'clock-panel--compact' : ''}`}>
    <div className="clock-panel__title"><div><h3>{title}</h3>{detail && <p>{detail}</p>}</div><span className={`clock-state ${remaining === 0 ? 'clock-state--done' : running ? 'clock-state--live' : ''}`}>{remaining === 0 ? t.done : running ? t.live : t.ready}</span></div>
    <div className={`clock-readout ${remaining === 0 ? 'clock-readout--done' : ''}`} role="timer" aria-label={`${title} : ${formatTime(remaining)}`}><span>{formatTime(remaining)}</span></div>
    <div className="clock-settings">
      <label>{t.duration} <span><input type="number" min="1" max="120" value={minutes} disabled={running} onChange={(event) => setDuration(event.target.value)} /> min</span></label>
    </div>
    <div className="clock-controls"><button className="clock-play" type="button" disabled={remaining === 0} onClick={() => setRunning((value) => !value)}>{running ? <><Pause size={15} /> {t.pause}</> : <><Play size={15} fill="currentColor" /> {t.start}</>}</button><button className="clock-reset" type="button" aria-label={`${t.reset} ${title}`} onClick={() => { setRunning(false); setRemaining(minutes * 60) }}><RotateCcw size={15} /> {t.reset}</button></div>
  </article>
}

function ProtectionClock({ title, t }) {
  const [remaining, setRemaining] = useState(30)
  const [running, setRunning] = useState(false)
  useEffect(() => {
    if (!running) return undefined
    const interval = window.setInterval(() => setRemaining((value) => Math.max(0, value - 1)), 1000)
    return () => window.clearInterval(interval)
  }, [running])
  useEffect(() => { if (remaining === 0) setRunning(false) }, [remaining])
  return <article className="clock-panel protection-clock clock-panel--compact">
    <div className="clock-panel__title"><div><h3><Shield size={15} /> {title}</h3><p>00:30 · 30 s</p></div><span className={`clock-state ${remaining === 0 ? 'clock-state--done' : running ? 'clock-state--live' : ''}`}>{remaining === 0 ? t.done : running ? t.live : t.ready}</span></div>
    <div className={`clock-readout ${remaining === 0 ? 'clock-readout--done' : ''}`} role="timer" aria-label={`${title} : ${formatTime(remaining)}`}><span>{formatTime(remaining)}</span></div>
    <div className="clock-controls"><button className="clock-play" type="button" disabled={remaining === 0} onClick={() => setRunning((value) => !value)}>{running ? <><Pause size={15} /> {t.pause}</> : <><Play size={15} fill="currentColor" /> {t.start}</>}</button><button className="clock-reset" type="button" aria-label={`${t.reset} ${title}`} onClick={() => { setRunning(false); setRemaining(30) }}><RotateCcw size={15} /> {t.reset}</button></div>
  </article>
}

function PublicSpeakingMode({ t }) {
  return <section className="mode-workspace"><div className="workspace-heading"><span className="timer-mode-icon"><Mic2 size={21} /></span><div><span className="section-kicker">{t.public.toUpperCase()}</span><h2>{t.publicWorkspace}</h2><p>{t.publicHint}</p></div></div><div className="single-clock"><ClockPanel title={t.publicClock} detail={t.public} initialMinutes={3} t={t} /></div></section>
}

function DebateMode({ t, title }) {
  return <section className="mode-workspace"><div className="session-display"><span className="section-kicker">{t.debateMode.toUpperCase()}</span><h2>{title || t.workspace}</h2><p>{t.sixSpeeches}</p></div>
    <div className="debate-timer-groups">{debateSections.map(({ team, key, speakers, icon: Icon }) => <section className={`debate-timer-group debate-timer-group--${key}`} key={key}><header className="debate-timer-group__header"><span><Icon size={18} /></span><div><span className="section-kicker">{t.teamLabel}</span><h3>{t.team[team]}</h3></div></header><div className="speaker-clock-grid">{speakers.map((speaker) => <ClockPanel key={`${key}-${speaker}`} title={`${t.team[team]} ${speaker}`} detail={`${t.speaker} ${speaker} · ${t.mainSpeech}`} initialMinutes={7} compact t={t} />)}<ProtectionClock title={t.protectionTimer} t={t} /></div></section>)}</div>
    <section className="reply-speeches"><div className="reply-heading"><div><span className="section-kicker">{t.debateEnd}</span><h3>{t.replyTitle} <span>· {t.reply}</span></h3></div><p>{t.replyHint}</p></div><div className="reply-clock-grid"><ClockPanel title={`${t.reply} · ${t.team.opposition}`} detail={t.replyTitle} initialMinutes={4} compact t={t} /><ClockPanel title={`${t.reply} · ${t.team.government}`} detail={t.replyTitle} initialMinutes={4} compact t={t} /></div></section>
  </section>
}

export function TimerPage({ onHome, onBureau, onDebate }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [mode, setMode] = useState(null)
  const [language, setLanguage] = useState('fr')
  const [choosingLanguage, setChoosingLanguage] = useState(false)
  const [sessionTitle, setSessionTitle] = useState(() => { try { return window.localStorage.getItem('esisa-debate-session-title') || '' } catch { return '' } })
  const t = labels[language]
  useEffect(() => { try { window.localStorage.setItem('esisa-debate-session-title', sessionTitle) } catch { /* local storage may be unavailable */ } }, [sessionTitle])
  const selectLanguage = (nextLanguage) => { setLanguage(nextLanguage); setMode('debate'); setChoosingLanguage(false) }
  return <main className="public-shell timer-page">
    <header className="topbar">
      <a className="brand" href="/" onClick={(event) => { event.preventDefault(); onHome() }}><Logo compact /><span>DEBATE CLUB <b>ESISA</b></span></a>
      <button className="menu-toggle" type="button" aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'} aria-controls="main-navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>{menuOpen ? <X size={20} /> : <Menu size={20} />}</button>
      <nav id="main-navigation" aria-label="Navigation principale" className={`main-nav ${menuOpen ? 'main-nav--open' : ''}`} onClick={() => setMenuOpen(false)}><a href="/" onClick={(event) => { event.preventDefault(); onHome() }}>{t.home}</a><a href="/le-debat" onClick={(event) => { event.preventDefault(); onDebate() }}>{t.debate}</a><a className="active" href="/chrono">{t.timers}</a><a href="/bureau" onClick={(event) => { event.preventDefault(); onBureau() }}>{t.bureau}</a></nav><span className="topbar-spacer" aria-hidden="true" />
    </header>
    <section className="timer-hero" dir={language === 'ar' ? 'rtl' : 'ltr'}><a className="timer-back" href="/" onClick={(event) => { event.preventDefault(); onHome() }}><ArrowLeft size={15} /> {t.back}</a><span className="eyebrow"><Sparkles size={15} /> {t.eyebrow}</span><h1>{t.hero}<br /><em>{t.heroAccent}</em></h1><p>{t.intro}</p><label className="session-title-field">{t.titleLabel}<input value={sessionTitle} onChange={(event) => setSessionTitle(event.target.value)} placeholder={t.titlePlaceholder} maxLength={100} /></label></section>
    <section className="timer-content">
      {!mode && !choosingLanguage ? <div className="mode-picker"><div className="mode-picker__heading"><span className="section-kicker">{t.modeLabel}</span><h2>{t.modeQuestion}</h2><p>{t.modeHint}</p></div><div className="mode-options"><button className="mode-option" type="button" onClick={() => setMode('public')}><span className="timer-mode-icon"><Mic2 size={22} /></span><span className="mode-option__copy"><strong>{t.public}</strong><small>{t.publicDesc}</small></span><span className="mode-option__arrow">→</span></button><button className="mode-option" type="button" onClick={() => setChoosingLanguage(true)}><span className="timer-mode-icon"><Scale size={22} /></span><span className="mode-option__copy"><strong>{t.debateMode}</strong><small>{t.debateDesc}</small></span><span className="mode-option__arrow">→</span></button></div></div> : choosingLanguage ? <div className="mode-picker language-picker"><button className="change-mode" type="button" onClick={() => setChoosingLanguage(false)}><ArrowLeft size={15} /> {t.changeMode}</button><div className="mode-picker__heading"><span className="section-kicker">{t.languageLabel}</span><h2>{t.languageQuestion}</h2><p>{t.languageHint}</p></div><div className="language-options"><button type="button" onClick={() => selectLanguage('fr')}>🇫🇷 <span>Français</span></button><button type="button" onClick={() => selectLanguage('en')}>🇬🇧 <span>English</span></button><button type="button" lang="ar" onClick={() => selectLanguage('ar')}>🇲🇦 <span>العربية</span></button></div></div> : <div dir={language === 'ar' ? 'rtl' : 'ltr'}><button className="change-mode" type="button" onClick={() => { setMode(null); setChoosingLanguage(false) }}><ArrowLeft size={15} /> {t.changeMode}</button>{mode === 'public' ? <PublicSpeakingMode t={t} /> : <DebateMode t={t} title={sessionTitle} />}<p className="timer-note"><Clock3 size={15} /> {t.note}</p></div>}
    </section>
    <footer className="site-footer">{t.footer}</footer>
  </main>
}
