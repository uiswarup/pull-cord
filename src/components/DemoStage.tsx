/* The 1440 × 900 showcase scene: the component, the virtual cursor and the recording hooks.
   Nothing here is needed to use <PullCord /> in a product. */
import { useEffect, useRef } from 'react';
import { PullCord, type PullCordHandle } from './PullCord';
import { YouTubeBannerModal } from './YouTubeBannerModal';
import { REC, query, startStage } from '../lib/engine';
import s from './DemoStage.module.css';

const HIDE_EXTRAS = REC || query.has('t');

export function DemoStage() {
  const stageRef = useRef<HTMLDivElement>(null), pcRef = useRef<PullCordHandle>(null);
  const curRef = useRef<SVGSVGElement>(null), ringRef = useRef<SVGCircleElement>(null);

  useEffect(() => {
    const ctrl = pcRef.current?.ctrl;
    if (!ctrl) return;
    const st = startStage({ stage: stageRef.current!, cursor: curRef.current!, cursorRing: ringRef.current! }, ctrl);
    return () => st.stop();
  }, []);

  return (
    <>
      <div className={s.stage} ref={stageRef}>
        <PullCord ref={pcRef} external />
        <svg className={s.cursor} ref={curRef} width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
          <circle ref={ringRef} cx="3" cy="3" r="0" fill="none" stroke="#fff" strokeWidth="1.5" />
          <path d="M3 2.5v19l5.2-4.6 3.3 7.4 3.2-1.4-3.3-7.3 6.9-.5z" fill="#111" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
      </div>
      <YouTubeBannerModal hidden={HIDE_EXTRAS} />
    </>
  );
}
