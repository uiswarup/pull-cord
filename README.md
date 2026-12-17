# Pull Cord

Pull Cord in the Paper look: warm paper tiles, thin Geist numerals, Geist Mono captions and one ultramarine accent; Night and Dusk are ink-dark states. Pull the cord and the next state of light (Night, Dawn, Day, Dusk) floods out in a circle from where the cord hangs.
The look lives in `src/content.ts` (mode colours), `src/styles/tokens.css` (card materials), `PullCord.module.css` and the colour strings in `src/lib/render.ts`.

```
npm install
npm run dev      # demo scene
npm run build
```

## Use the component

```tsx
import { PullCord } from './components/PullCord';

<div style={{ width: 480, height: 760 }}>
  <PullCord defaultTheme="night" onChange={id => document.documentElement.dataset.theme = id} />
</div>
```

It fills its container: the cord hangs from the top edge, the card sits in the middle, the flood covers the whole box. Below 440 × 740 it scales down as a whole.

| Prop | Default | |
|---|---|---|
| `content` | `CONTENT` | modes, copy and glyphs from `src/content.ts` |
| `defaultTheme` | first mode | mode id to start with |
| `remember` | `true` | keep the chosen mode in `sessionStorage` for the session |
| `hotkeys` | `true` | 1–4 and arrows on the whole page; `false` = only while focus is inside |
| `onChange(id)` | — | called when a person changes the mode |

Modes, copy and glyphs live in `src/content.ts`; card colours, radii and type in `src/styles/tokens.css` (one block per mode id).

## What a person can do

- Pull the handle down and let go: past the threshold (64 px) the next mode comes on and a "Release for …" chip shows; short of it the handle springs back.
- Click or tap the handle — next mode. Enter or Space when it has focus.
- Pick a mode with the four buttons in the panel, or step with the round button.
- Keys 1–4 and the arrows.
- Move the pointer past the handle and it sways.

## Demo scene

`src/components/DemoStage.tsx` is the 1440 × 900 scene used for the preview video. A virtual cursor plays the 14 s script with the same model events a person sends.

| URL | Mode |
|---|---|
| `/` | demo until the first human action, back after 10 s idle; skipped when a mode is already remembered |
| `/?demo=0` | no demo |
| `/?rec` | demo only on a virtual clock, input ignored; drive frames with `window.__render(t)`; `html[data-ready="1"]` when ready |
| `/?t=6` | still frame of the demo at 6 s, Space plays on |

Space pauses the demo, R restarts it. With `prefers-reduced-motion` there is no demo and modes switch without motion.

Fonts: Geist and Geist Mono, SIL Open Font License 1.1 (`public/fonts/OFL-Geist.txt`, `OFL-GeistMono.txt`).
