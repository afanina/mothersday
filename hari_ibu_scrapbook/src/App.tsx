import { useEffect, useRef, useState, type CSSProperties } from 'react'
import Letter from './Letter'
import { photos } from './photos'

type Stage = 'envelope-closed' | 'envelope-opening' | 'photos-spreading' | 'photos-ready' | 'letter-taking-out' | 'letter-unfolding-1' | 'letter-unfolding-2' | 'letter-open' | 'letter-closing-content' | 'letter-folding-2' | 'letter-folding-1' | 'letter-returning'
type MusicStatus = 'paused' | 'playing' | 'missing' | 'blocked'

// [tahap berikutnya, durasi ms] — samakan dengan transisi di style.css
const flow: Partial<Record<Stage, [Stage, number]>> = {
  'envelope-opening': ['photos-spreading', 700],
  'photos-spreading': ['photos-ready', 1850],
  'letter-taking-out': ['letter-unfolding-1', 620],
  'letter-unfolding-1': ['letter-unfolding-2', 680],
  'letter-unfolding-2': ['letter-open', 620],
  'letter-closing-content': ['letter-folding-2', 280],
  'letter-folding-2': ['letter-folding-1', 640],
  'letter-folding-1': ['letter-returning', 620],
  'letter-returning': ['photos-ready', 600],
}
// posisi akhir: [x, y, rotasi]; x & y = pecahan lebar/tinggi layar
const tall = [[-.25, -.29, -8], [.25, -.28, 7], [-.32, .25, 6], [0, .34, -3], [.32, .25, -7]]
const wide = [[-.34, -.23, -8], [.34, -.23, 7], [-.37, .23, 6], [.37, .23, -7], [0, .31, 3]]

function useViewport() {
  const read = () => ({ w: document.documentElement.clientWidth, h: window.innerHeight })
  const [size, setSize] = useState(read)
  useEffect(() => {
    const on = () => setSize(read())
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  return size
}

export default function App() {
  const [stage, setStage] = useState<Stage>('envelope-closed')
  const [active, setActive] = useState<string | null>(null)
  const [musicStatus, setMusicStatus] = useState<MusicStatus>('paused')
  const audio = useRef<HTMLAudioElement>(null)
  const { w, h } = useViewport()

  useEffect(() => {
    audio.current?.play().catch(() => setMusicStatus('blocked'))
  }, [])

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const step = flow[stage]
    if (step) {
      const t = window.setTimeout(() => setStage(step[0]), reduced ? 80 : step[1])
      return () => window.clearTimeout(t)
    }
  }, [stage])

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setActive(null)
      setStage(s => (s === 'letter-open' ? 'letter-closing-content' : s))
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [])

  const toggleMusic = () => {
    const a = audio.current
    if (!a) return
    if (a.paused) {
      a.play().catch(() => setMusicStatus('blocked'))
    } else {
      a.pause()
      setMusicStatus('paused')
    }
  }

  const clickEnvelope = () => {
    if (stage === 'envelope-closed') {
      audio.current?.play().catch(() => setMusicStatus('blocked'))
      setStage('envelope-opening')
    } else if (stage === 'photos-ready') {
      setActive(null)
      setStage('letter-taking-out')
    }
  }

  const musicLabel = musicStatus === 'playing' ? 'Jeda musik' : 'Putar musik'
  const musicHint = musicStatus === 'missing'
    ? 'Tambahkan file musik.mp3 ke folder assets agar musik tersedia.'
    : musicStatus === 'blocked'
      ? 'Browser memblokir autoplay. Ketuk tombol musik untuk memutarnya.'
      : 'Musik diputar otomatis jika diizinkan browser.'
  const opened = stage !== 'envelope-closed'
  const spread = opened && stage !== 'envelope-opening'
  const inLetter = stage.startsWith('letter')
  const portrait = h > w
  const photoW = portrait ? Math.min(w * .29, h * .17, 220) : Math.min(w * .15, h * .21, 250)
  const bigW = Math.min(w * .86, h * .56, 400)
  const envW = portrait ? Math.min(w * .64, 420) : Math.min(w * .28, h * .42, 460)

  return (
    <main className={`scrapbook ${stage}`} style={{ '--ew': `${envW}px`, '--bw': `${bigW}px` } as CSSProperties}>
      <h1 className="sr-only">Untuk Mama, dengan cinta</h1>
      {['✿', '❋', '✦'].map((c, i) => <span key={c} className={`deco d${i}`} aria-hidden="true">{c}</span>)}
      <div className="bunting" aria-hidden="true">{Array.from({ length: 16 }, (_, i) => <i key={i} />)}</div>
      <p className="banner">Selamat Hari Ibu</p>
      {opened && (
        <div className="confetti" aria-hidden="true">
          {Array.from({ length: 36 }, (_, i) => (
            <span key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 12) * .45}s`, animationDuration: `${5 + (i % 5)}s` }}>
              {['🌸', '♥', '✿', '🌷', '✦', '♥'][i % 6]}
            </span>
          ))}
        </div>
      )}
      <footer>untuk Mama ♡</footer>
      <button
        className="music-toggle"
        type="button"
        aria-label={musicLabel}
        aria-pressed={musicStatus === 'playing'}
        title={musicHint}
        onClick={toggleMusic}
      >
        <span className={musicStatus === 'playing' ? 'music-note playing' : 'music-note'} aria-hidden="true">♫</span>
        <span>{musicLabel}</span>
      </button>

      <div className={opened ? 'env env-back open' : 'env env-back'} aria-hidden="true">
        <span className="flap" /><span className="slip" onClick={clickEnvelope}>Ketuk surat ini ♡</span>
        <img className="seal" src="/assets/mail.png" alt="" aria-hidden="true" />
      </div>
      <button className="env env-front" type="button" onClick={clickEnvelope}
        disabled={opened && stage !== 'photos-ready'}
        aria-label={opened ? 'Keluarkan surat lagi' : 'Buka amplop'}>
        <span className="pocket" />
      </button>

      {active && <button className="dim" type="button" aria-label="Tutup kartu" onClick={() => setActive(null)} />}

      {photos.map((p, i) => {
        const [x, y, r] = (portrait ? tall : wide)[i]
        const on = active === p.id
        const transform = on ? 'translate(-50%,-50%)'
          : `translate(-50%,-50%) translate(${spread ? x * w : 0}px, ${spread ? y * h : 0}px) rotate(${spread ? r : 0}deg) scale(${photoW / bigW})`
        return (
          <button key={p.id} type="button" className={`photo${spread ? ' out' : ''}${on ? ' active' : ''}`}
            style={{ transform, '--d': `${i * .28}s` } as CSSProperties}
            disabled={stage !== 'photos-ready'} aria-pressed={on}
            aria-label={on ? `${p.title}. ${p.message} Ketuk untuk menutup.` : `Buka pesan: ${p.caption}`}
            onClick={e => { e.stopPropagation(); setActive(on ? null : p.id) }}>
            <span className="flip">
              <span className="face front">
                <img src={`/assets/${p.file}`} alt="" decoding="async"
                  onError={e => { e.currentTarget.onerror = null; e.currentTarget.src = '/assets/placeholder.svg' }} />
                <span className="caption">{p.caption}</span>
              </span>
              <span className="face back">
                <span className="head"><b aria-hidden="true">✕</b></span>
                <span className="flower" aria-hidden="true">❦</span>
                <strong>{p.title}</strong>
                <span>{p.message}</span>
              </span>
            </span>
          </button>
        )
      })}

      {inLetter && (
        <div className="letter-layer" onClick={() => stage === 'letter-open' && setStage('letter-closing-content')}>
          <div className="letter" onClick={e => e.stopPropagation()} style={{ '--s': Math.min(1, envW * .8 / (Math.min(w * .92, 540) / 2)) } as CSSProperties}>
            {['t', 'b'].map(row => (
              <div key={row} className={`row ${row}`} aria-hidden="true">
                {['l', 'r'].map(col => (
                  <div key={col} className={`cell ${col}`}>
                    <span className="side inside" />
                    <span className="side outside">{row === 'b' && col === 'l' && <>💐<br />Untuk mama<br />tersayang ♥</>}</span>
                  </div>
                ))}
              </div>
            ))}
            <article className="content letter-content" aria-label="Surat untuk mama" tabIndex={0}
              onClick={() => stage === 'letter-open' && setStage('letter-closing-content')}>
              <Letter />
            </article>
          </div>
        </div>
      )}

      <audio
        ref={audio}
        src="/assets/music.mp3"
        loop
        preload="auto"
        onPlay={() => setMusicStatus('playing')}
        onPause={() => setMusicStatus(current => current === 'blocked' ? current : 'paused')}
        onError={() => setMusicStatus('missing')}
      />
    </main>
  )
}
