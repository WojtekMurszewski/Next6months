import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import bliss from '../cats/bliss.webp';
import dance from '../cats/dance.webp';
import highFive from '../cats/high-five.webp';
import proud from '../cats/proud.webp';
import really from '../cats/really.webp';
import respect from '../cats/respect.webp';
import skateboard from '../cats/skateboard.webp';
import toldYou from '../cats/told-you.webp';
import yes from '../cats/yes.webp';
import you from '../cats/you.webp';
import { pickOther } from '../logic/celebration';
import { closeDialog } from './closeDialog';
import { Confetti } from './Confetti';
import { IconButton } from './components';

/** Where the pictures come from: cats/SOURCES.md. */
const CATS: { src: string; text: string; isNarrow?: boolean }[] = [
  { src: yes, text: 'JEEEST!' },
  { src: you, text: 'KTO TO ZROBIŁ? TY!' },
  { src: highFive, text: 'PIĄTKA!' },
  { src: skateboard, text: 'NIE DO ZATRZYMANIA' },
  { src: really, text: 'TY TAK SERIO?!' },
  { src: toldYou, text: 'HA! A NIE MÓWIŁEM?' },
  { src: dance, text: 'TANIEC ZWYCIĘSTWA', isNarrow: true },
  { src: bliss, text: 'CZYSTA SATYSFAKCJA' },
  { src: respect, text: 'WIDZIAŁEM. SZACUN.' },
  { src: proud, text: 'DUMA MNIE ROZPIERA' },
];
type CatPicture = (typeof CATS)[number];

/** How long the cat stays after a tick that does not complete the goal yet. */
const STAY_MS = 3000;

let last: number | null = null;

/** Call it when the goal is ticked, not while rendering, which may happen more than once. */
export function nextCat(): CatPicture {
  last = pickOther(CATS.length, last);
  return CATS[last]!;
}

export interface Success {
  title: string;
  count: number;
  target: number;
  cat: CatPicture;
}

/** After a new tick of a yearly goal: a random cat for a moment, and a bigger one once the goal is completed. */
export function Celebration({ success, onClose }: { success: Success; onClose: () => void }) {
  const { cat } = success;
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let isOld = false;
    const show = () => !isOld && setReady(true);
    const image = new Image();
    image.src = cat.src;
    image.decode().then(show, show);
    return () => {
      isOld = true;
    };
  }, [cat]);
  if (!ready) return null;
  const Shown = success.count >= success.target ? Finale : Step;
  return createPortal(<Shown success={success} onClose={onClose} />, document.body);
}

interface ShownProps {
  success: Success;
  onClose: () => void;
}

function Meme({ cat }: { cat: CatPicture }) {
  return (
    <span className={cat.isNarrow ? 'meme is-narrow' : 'meme'}>
      <img src={cat.src} alt="" />
      <b>{cat.text}</b>
    </span>
  );
}

function Step({ success, onClose }: ShownProps) {
  const close = useRef(onClose);
  close.current = onClose;
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => (leaving ? close.current() : setLeaving(true)), leaving ? 250 : STAY_MS);
    return () => clearTimeout(timer);
  }, [leaving]);
  return (
    <>
      <div className="cheer" role="status">
        <button type="button" className={leaving ? 'is-leaving' : undefined} onClick={() => setLeaving(true)}>
          <Meme cat={success.cat} />
          <span className="cheer-count">{success.count} z {success.target}</span>
          <span className="visually-hidden">Zamknij</span>
        </button>
      </div>
      <Confetti pieces={40} from={{ x: 0.5, y: 0.75 }} />
    </>
  );
}

function Finale({ success, onClose }: ShownProps) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (ref.current?.open) return;
    ref.current?.showModal();
    ref.current?.focus();
  }, []);
  return (
    <dialog
      ref={ref}
      tabIndex={-1}
      className="finale"
      aria-label={`Cel ukończony: ${success.title}`}
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault();
        void closeDialog(ref.current);
      }}
    >
      <IconButton icon="close" label="Zamknij" onClick={() => void closeDialog(ref.current)} />
      <div className="finale-body">
        <Meme cat={success.cat} />
        <h2>Cel ukończony!</h2>
        <p>{success.title}</p>
      </div>
      <Confetti pieces={160} from={{ x: 0.5, y: 0.8 }} />
    </dialog>
  );
}
