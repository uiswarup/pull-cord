import { useEffect, useRef, useState } from 'react'

// Kheenchne ki setting (pixel)
const LIGHT_AT = 30 // itna halka kheencho → light
const DARK_AT = 120 // itna zor se kheencho → dark
const MAX_PULL = 230 // rassi isse zyada nahi khinchti
const REST = 120 // bina kheenche knob ki jagah

const THEMES = {
  dark: {
    bg: '#08090b', card: '#0e0f13', ink: '#f4f4f6', muted: '#7d7f8a', dot: 'rgba(255,255,255,.07)',
    panel: 'radial-gradient(120% 90% at 50% 0%, #3b55d6, #17246b 55%, #0c1236)',
    name: 'Night', glow: '12%', warmth: '2200 K', range: '19:00 – 05:00',
  },
  light: {
    bg: '#efecea', card: '#fffdfa', ink: '#1b1a20', muted: '#8d8890', dot: 'rgba(0,0,0,.08)',
    panel: 'radial-gradient(120% 90% at 50% 0%, #ffd18a, #ff9f68 55%, #f2777a)',
    name: 'Day', glow: '86%', warmth: '5600 K', range: '05:00 – 19:00',
  },
}

const FONT = {
  0: '01110100011001110101110011000101110', 1: '00100011000010000100001000010001110',
  2: '01110100010000100010001000100011111', 3: '11110000010000101110000010000111110',
  4: '00010001100101010010111110001000010', 5: '11111100001111000001000011000101110',
  6: '00110010001000011110100011000101110', 7: '11111000010001000100010000100001000',
  8: '01110100011000101110100011000101110', 9: '01110100011000101111000010001001100',
  ':': '00000001000010000000001000010000000',
}

function DotTime({ value }) {
  let x = 0
  const dots = []
  for (const ch of value) {
    const narrow = ch === ':'
    FONT[ch].split('').forEach((bit, i) => {
      if (bit === '1') dots.push(<circle key={`${x}-${i}`} cx={x + (i % 5) * 5 + 2 - (narrow ? 5 : 0)} cy={Math.floor(i / 5) * 5 + 2} r="1.8" />)
    })
    x += narrow ? 18 : 30
  }
  return <svg width={x - 5} height="35" viewBox={`0 0 ${x - 5} 35`} fill="currentColor" aria-label={value}>{dots}</svg>
}

function DotIcon({ night }) {
  const dots = []
  for (let gy = -8; gy <= 8; gy++) {
    for (let gx = -8; gx <= 8; gx++) {
      const d = Math.hypot(gx, gy)
      let on
      if (night) on = d <= 7.2 && Math.hypot(gx - 4, gy + 2) > 6
      else on = d <= 4.3 || (d > 5.8 && d < 8.2 && (gx === 0 || gy === 0 || Math.abs(gx) === Math.abs(gy)))
      if (on) dots.push(<circle key={`${gx},${gy}`} cx={gx * 5.4 + 48} cy={gy * 5.4 + 48} r="1.9" />)
    }
  }
  return <svg width="96" height="96" viewBox="0 0 96 96" fill="currentColor" aria-hidden="true">{dots}</svg>
}

function Scene({ theme, time, scale, onPick }) {
  const t = THEMES[theme]
  return (
    <div className="ls-scene" style={{ background: `radial-gradient(${t.dot} 1px, transparent 1.5px) 0 0 / 12px 12px, ${t.bg}`, color: t.ink }}>
      <div className="ls-stage" style={{ transform: `translate(-50%, -50%) scale(${scale})` }}>
        <div className="ls-card" style={{ background: t.card }}>
          <div className="ls-row" style={{ color: t.muted }}><span>Light</span><span>{t.range}</span></div>
          <div className="ls-name">{t.name}</div>
          <DotIcon night={theme === 'dark'} />
          <DotTime value={time} />
          <div className="ls-panel" style={{ background: t.panel }}>
            <div className="ls-row">
              <span><b>{t.glow}</b><small>Glow</small></span>
              <small>Pull the cord</small>
              <span style={{ textAlign: 'right' }}><b>{t.warmth}</b><small>Warmth</small></span>
            </div>
            <div className="ls-tabs">
              {['light', 'dark'].map((name) => (
                <button key={name} type="button" className={name === theme ? 'on' : ''} onClick={() => onPick?.(name)} tabIndex={onPick ? 0 : -1}>
                  {name === 'light' ? '☀ Day' : '☾ Night'}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

const clock = () => new Date().toTimeString().slice(0, 5)

export default function LampSwitch() {
  const [theme, setTheme] = useState('dark')
  const [next, setNext] = useState(null) // ghere ke andar dikhne wali theme
  const [time, setTime] = useState(clock)
  const [scale, setScale] = useState(1)

  const rootRef = useRef(null)
  const overlayRef = useRef(null)
  const ropeRef = useRef(null)
  const knobRef = useRef(null)
  const hintRef = useRef(null)
  const api = useRef({})
  const themeRef = useRef(theme)
  themeRef.current = theme

  useEffect(() => {
    const id = setInterval(() => setTime(clock()), 1000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    const root = rootRef.current
    const knob = knobRef.current
    const pos = { x: 0, y: REST }
    const vel = { x: 0, y: 0 }
    const reveal = { r: 0, goal: 0, commit: null, x: 0, y: 0 }
    let drag = null
    let s = 1
    let raf = 0
    let last = performance.now()

    const resize = () => {
      s = Math.min(1, root.clientWidth / 380, root.clientHeight / 700)
      setScale(s)
    }
    const observer = new ResizeObserver(resize)
    observer.observe(root)
    resize()

    // stage ke point ko screen par
    const toScreen = (x, y) => ({ x: root.clientWidth / 2 + x * s, y: root.clientHeight / 2 + (y - 350) * s })

    const target = () => {
      const pull = pos.y - REST
      return pull >= DARK_AT ? 'dark' : pull >= LIGHT_AT ? 'light' : null
    }

    const change = (to) => {
      if (to === themeRef.current && !reveal.commit) return
      themeRef.current = reveal.commit = to
      setNext(to)
      reveal.goal = Math.hypot(root.clientWidth, root.clientHeight) * 1.1
    }

    const down = (e) => {
      if (reveal.commit) return
      knob.setPointerCapture(e.pointerId)
      drag = { px: e.clientX, py: e.clientY, x: pos.x, y: pos.y - REST }
    }
    const move = (e) => {
      if (!drag) return
      const dx = drag.x + (e.clientX - drag.px) / s
      const dy = Math.max(-30, drag.y + (e.clientY - drag.py) / s)
      // rubber: jitna zyada kheencho, utna bhaari
      pos.y = REST + (dy > 0 ? MAX_PULL * (1 - Math.exp(-dy / MAX_PULL)) : dy)
      pos.x = 130 * Math.tanh(dx / 180)
    }
    const up = () => {
      if (!drag) return
      drag = null
      const to = target()
      if (to && to !== themeRef.current) change(to)
      else reveal.goal = 0
      navigator.vibrate?.(12)
    }
    const key = (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return
      e.preventDefault()
      vel.y = 900
      change(themeRef.current === 'dark' ? 'light' : 'dark')
    }

    knob.addEventListener('pointerdown', down)
    knob.addEventListener('pointermove', move)
    knob.addEventListener('pointerup', up)
    knob.addEventListener('pointercancel', up)
    knob.addEventListener('keydown', key)
    api.current.pick = (to) => { vel.y = 700; change(to) }

    const tick = (now) => {
      const dt = Math.min(0.032, Math.max(0, now - last) / 1000)
      last = now
      if (!drag) {
        // spring: chhodne par uchhalta hai
        for (const [axis, rest] of [['x', 0], ['y', REST]]) {
          vel[axis] += (-260 * (pos[axis] - rest) - 9 * vel[axis]) * dt
          pos[axis] += vel[axis] * dt
        }
      } else {
        vel.x = vel.y = 0
      }

      const stretch = Math.max(0, pos.y - REST)
      const slack = Math.max(0, REST - pos.y)
      const bend = pos.x * 0.15 + slack * 0.9 + (drag ? 0 : vel.y * 0.015)
      const anchor = toScreen(0, 0)
      const end = toScreen(pos.x, pos.y)
      ropeRef.current.setAttribute('d', `M ${anchor.x} -10 Q ${(anchor.x + end.x) / 2 + bend * s} ${end.y / 2} ${end.x} ${end.y}`)
      // khinchne par rassi patli hoti hai
      ropeRef.current.style.strokeWidth = `${Math.max(1.2, 4 - stretch / 55) * s}px`
      const angle = Math.atan2(-pos.x, pos.y) * 0.8
      const squash = 1 + Math.min(0.18, stretch / 900)
      knob.style.transform = `translate(${end.x}px, ${end.y}px) scale(${s}) translate(-50%, 0) rotate(${angle}rad) scale(${2 - squash}, ${squash})`

      const to = drag ? target() : null
      const hint = hintRef.current
      hint.style.opacity = drag ? 1 : 0
      hint.style.transform = `translate(${end.x + 30 * s}px, ${end.y + 20 * s}px)`
      hint.textContent = !to ? 'Aur kheencho…' : to === themeRef.current ? `Pehle se ${THEMES[to].name} hai` : `Chhodo → ${THEMES[to].name}`

      reveal.x = end.x
      reveal.y = end.y + 30 * s
      if (drag) {
        if (to && to !== themeRef.current) {
          setNext(to)
          reveal.goal = 60 + stretch * 1.1
        } else reveal.goal = 0
      }
      reveal.r += (reveal.goal - reveal.r) * (1 - Math.exp(-(reveal.commit ? 7 : 16) * dt))
      if (overlayRef.current) overlayRef.current.style.clipPath = `circle(${reveal.r}px at ${reveal.x}px ${reveal.y}px)`
      if (reveal.commit && reveal.r > reveal.goal * 0.92) {
        setTheme(reveal.commit)
        setNext(null)
        reveal.commit = null
        reveal.r = reveal.goal = 0
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(raf)
      observer.disconnect()
      knob.removeEventListener('pointerdown', down)
      knob.removeEventListener('pointermove', move)
      knob.removeEventListener('pointerup', up)
      knob.removeEventListener('pointercancel', up)
      knob.removeEventListener('keydown', key)
    }
  }, [])

  return (
    <div ref={rootRef} className="ls-root">
      <style>{CSS}</style>
      <Scene theme={theme} time={time} scale={scale} onPick={(name) => api.current.pick(name)} />
      {next && (
        <div ref={overlayRef} className="ls-overlay" style={{ clipPath: 'circle(0px)' }} aria-hidden="true">
          <Scene theme={next} time={time} scale={scale} />
        </div>
      )}
      <svg className="ls-svg"><path ref={ropeRef} /></svg>
      <button ref={knobRef} type="button" className="ls-knob" aria-label="Theme badalne ke liye rassi kheencho">
        {theme === 'dark' ? '☾' : '☀'}
      </button>
      <div ref={hintRef} className="ls-hint" />
    </div>
  )
}

const CSS = `
.ls-root { position: relative; width: 100%; height: 100vh; height: 100svh; overflow: hidden; font-family: Outfit, system-ui, sans-serif; user-select: none; }
.ls-root * { box-sizing: border-box; }
.ls-scene, .ls-overlay { position: absolute; inset: 0; }
.ls-overlay { pointer-events: none; }
.ls-stage { position: absolute; left: 50%; top: 50%; width: 380px; height: 700px; }
.ls-card { position: absolute; left: 25px; top: 210px; width: 330px; height: 465px; border-radius: 34px; padding: 18px 10px 10px; display: flex; flex-direction: column; align-items: center; box-shadow: 0 30px 80px rgba(0,0,0,.22), 0 0 0 1px rgba(128,128,140,.16); }
.ls-row { width: 100%; display: flex; justify-content: space-between; align-items: center; padding: 0 12px; font-size: 12px; }
.ls-name { font-size: 34px; margin: 14px 0 6px; }
.ls-card > svg { margin-bottom: 14px; flex: none; }
.ls-panel { margin-top: auto; width: 100%; border-radius: 26px; padding: 16px 0 12px; color: #fff; }
.ls-panel b { display: block; font-weight: 500; font-size: 16px; }
.ls-panel small { display: block; font-size: 11px; opacity: .75; }
.ls-tabs { display: flex; gap: 4px; margin: 14px 12px 0; padding: 4px; border-radius: 99px; background: rgba(0,0,0,.24); }
.ls-tabs button { flex: 1; border: 0; border-radius: 99px; padding: 10px; background: none; color: #fff; font: inherit; font-size: 14px; cursor: pointer; }
.ls-tabs button.on { background: #fff; color: #17182a; }
.ls-svg { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
.ls-svg path { fill: none; stroke: #9a979f; stroke-linecap: round; }
.ls-knob { position: absolute; left: 0; top: -6px; width: 36px; height: 68px; border: 1px solid rgba(255,255,255,.18); border-radius: 99px; background: linear-gradient(100deg, #3a3d52, #14151f 60%); color: #fff; font-size: 18px; cursor: grab; touch-action: none; transform-origin: 0 0; box-shadow: 0 12px 24px rgba(0,0,0,.35); }
.ls-knob:active { cursor: grabbing; }
.ls-hint { position: absolute; left: 0; top: 0; padding: 7px 12px; border-radius: 10px; background: #fff; color: #222; font-size: 12px; white-space: nowrap; box-shadow: 0 6px 20px rgba(0,0,0,.2); pointer-events: none; opacity: 0; transition: opacity .2s; }
`
