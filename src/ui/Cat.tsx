import type { ReactNode } from 'react';

/**
 * The cat shown where there is nothing yet: always the same one, built from the parts below, in
 * another pose on every screen. Drawn for this app. The moving parts are animated in styles.css.
 */
export type CatPose = 'year' | 'month' | 'week' | 'today' | 'summary';

const FUR = '#f2a65a';
const STRIPE = '#d9823b';
const WHITE = '#fff8ef';
const LINE = '#2b2422';
const HAT = '#8a6a4f';
const STAR = '#f7cf4f';

const CAPTIONS: Record<CatPose, string> = {
  year: 'O czym marzysz w tym roku?',
  month: 'Co chcesz zrobić w tym miesiącu?',
  week: 'Siłownia? Bieganie? Ustal rytm tygodnia.',
  today: 'Kot śpi, bo nie ma co robić.',
  summary: 'Kot szukał, ale nie ma jeszcze danych do raportu.',
};

/** What is inside moves around the point (x, y); its drawing keeps the coordinates of the picture. */
function Moving({ name, x, y, children }: { name: string; x: number; y: number; children: ReactNode }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={`cat-${name}`}>
        <g transform={`translate(${-x} ${-y})`}>{children}</g>
      </g>
    </g>
  );
}

const SleepingEyes = () => <path fill="none" strokeWidth="5" d="M-41-2c4 7 14 7 18 0M23-2c4 7 14 7 18 0" />;
const HappyEyes = () => <path fill="none" strokeWidth="5" d="M-41 3c4-8 14-8 18 0M23 3c4-8 14-8 18 0" />;

/** The glint shows where the cat is looking. */
function OpenEyes({ glint: [x, y] }: { glint: [number, number] }) {
  return [-32, 32].map((eye) => (
    <g key={eye} stroke="none">
      <ellipse cx={eye} cy="0" rx="7.5" ry="9.5" fill={LINE} />
      <circle cx={eye + x} cy={y} r="3" fill={WHITE} />
    </g>
  ));
}

/** Centred on (0, 0); "face" shifts the features a little to the side the cat is turned to. */
function Head(props: { x: number; y: number; tilt?: number; face?: [number, number]; eyes: ReactNode; children?: ReactNode }) {
  const [faceX, faceY] = props.face ?? [0, 0];
  return (
    <g transform={`translate(${props.x} ${props.y}) rotate(${props.tilt ?? 0})`}>
      <path fill={FUR} d="M-55-16L-59-58c0-6 6-8 10-5l30 22c12-3 26-3 38 0l30-22c4-3 10-1 10 5l-4 42c6 9 8 18 7 26-3 26-30 40-62 40s-59-14-62-40c-1-8 1-17 7-26z" />
      <g stroke="none">
        <path fill="#f7c6bd" d="M-49-51l3 24 17-10zM49-51l-3 24-17-10z" />
        <path fill={STRIPE} d="M-5-42h10l-2 20c-1 4-5 4-6 0zM-21-39l8-2 1 14c0 4-4 4-5 1zM21-39l-8-2-1 14c0 4 4 4 5 1z" />
      </g>
      <g transform={`translate(${faceX} ${faceY})`}>
        <g stroke="none">
          <path fill={WHITE} d="M0-4c10 0 14 8 24 14 12 7 8 26-24 26s-36-19-24-26c10-6 14-14 24-14z" />
          <path fill="#f28f86" opacity=".6" d="M-49 14a9 6 0 1 0 18 0 9 6 0 1 0-18 0M31 14a9 6 0 1 0 18 0 9 6 0 1 0-18 0" />
        </g>
        {props.eyes}
        <path fill="none" strokeWidth="5" d="M0 14v4c0 7-11 8-14 2M0 18c0 7 11 8 14 2" />
        <path fill="#e8776f" strokeWidth="3" d="M-6 7h12c2 0 2 3 0 4l-6 5-6-5c-2-1-2-4 0-4z" />
      </g>
      <path fill="none" strokeWidth="3" d="M-59 8l-16-3M-58 18l-16 4M59 8l16-3M58 18l16 4" />
      {props.children}
    </g>
  );
}

function Paw({ x, y, turn = 0 }: { x: number; y: number; turn?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <path fill={WHITE} d="M-23 0c0-13 10-19 23-19s23 6 23 19c0 11-9 16-23 16s-23-5-23-16z" />
      <path fill="none" strokeWidth="4" d="M-7 6v8M7 6v8" />
    </g>
  );
}

function Tail({ d, tip }: { d: string; tip: string }) {
  return (
    <g fill="none">
      <path strokeWidth="28" d={d} />
      <path stroke={FUR} strokeWidth="17" d={d} />
      <path stroke={WHITE} strokeWidth="17" d={tip} />
    </g>
  );
}

/** A leg in the air, with the paw at its end. */
function Leg({ d, x, y, turn }: { d: string; x: number; y: number; turn: number }) {
  return (
    <>
      <path fill="none" strokeWidth="36" d={d} />
      <path fill="none" stroke={FUR} strokeWidth="24" d={d} />
      <Paw x={x} y={y} turn={turn} />
    </>
  );
}

/** Without the head; (x, y) is the middle of the head. With one paw down the other one is busy. */
function SittingBody({ x, y, oneRaised = false }: { x: number; y: number; oneRaised?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path fill={FUR} d="M-42 30C-62 60-70 92-66 122c1 8 6 10 14 10H52c8 0 13-2 14-10 4-30-4-62-24-92z" />
      <g stroke="none">
        <path fill={STRIPE} d="M-59 66l20 5c6 2 5 8-1 8l-22-2zM-65 90l16 3c5 1 5 7 0 7h-17zM59 66l-20 5c-6 2-5 8 1 8l22-2zM65 90l-16 3c-5 1-5 7 0 7h17z" />
        <path fill={WHITE} d="M-24 40c-6 26 2 48 24 50 22-2 30-24 24-50z" />
      </g>
      <path fill="none" strokeWidth="5" d={oneRaised ? 'M-42 116V98M6 100v18' : 'M-42 116V98M0 100v18M42 116V98'} />
      <Paw x={-22} y={120} />
      {!oneRaised && <Paw x={22} y={120} />}
    </g>
  );
}

/** Looks at a star and slowly waves its tail. */
function YearCat() {
  return (
    <>
      <Moving name="tail" x={172} y={192}>
        <Tail d="M170 192c48 8 72-18 62-48-6-16 4-30 16-28" tip="M243 117c2-1 3-1 5-1" />
      </Moving>
      <SittingBody x={120} y={72} />
      <Head x={120} y={72} tilt={-9} face={[4, -5]} eyes={<OpenEyes glint={[3, -4]} />} />
      <path fill={STAR} d="M265.6 22.3L270.4 37.5L285.7 42.1L272.7 51.4L273 67.3L260.2 57.9L245.2 63.1L250.2 48L240.5 35.3L256.5 35.3z" />
      <path fill="none" stroke={STAR} strokeWidth="4" d="M218 24v12M212 30h12M296 86v10M291 91h10" />
    </>
  );
}

/** Nudges a page of a calendar. */
function MonthCat() {
  const days = [0, 1, 2].flatMap((row) => [0, 1, 2, 3].map((column) => ({ row, column }))).slice(0, 11);
  return (
    <>
      <Tail d="M62 194c-34 4-46-18-36-36" tip="M28 160l-2-2" />
      <SittingBody x={110} y={72} oneRaised />
      <Moving name="page" x={246} y={88}>
        <g transform="rotate(7 246 142)">
          <path fill={WHITE} d="M202 96h88v84l-16 16h-72z" />
          <path fill="var(--fill)" d="M202 96h88v24h-88z" />
          <path fill="#e9dccb" d="M290 180h-16v16z" />
          <path fill="none" strokeWidth="5" d="M222 88v14M246 88v14M270 88v14" />
          <g stroke="none">
            {days.map(({ row, column }) => (
              <rect
                key={`${row}-${column}`}
                x={213 + column * 18}
                y={130 + row * 19}
                width="11"
                height="11"
                rx="3"
                fill={row === 1 && column === 2 ? '#e8776f' : '#cfc3b4'}
              />
            ))}
          </g>
        </g>
      </Moving>
      <Moving name="nudge" x={138} y={146}>
        <Leg d="M138 146c14 12 28 12 42 4" x={196} y={142} turn={-112} />
      </Moving>
      <Head x={110} y={72} tilt={5} face={[7, 3]} eyes={<OpenEyes glint={[3, 3]} />} />
    </>
  );
}

/** Lies on its back and sometimes kicks with a paw. */
function WeekCat() {
  const body = 'M100 150c10-34 50-46 96-44 54 2 88 26 88 56 0 26-22 38-60 38H140c-28 0-46-18-40-50z';
  return (
    <g transform="translate(16 17) scale(.92)">
      <Tail d="M250 189c42 7 66-4 58-38" tip="M308.5 155l-.5-4" />
      <Leg d="M226 134c-3-18-1-32 4-44" x={233} y={72} turn={192} />
      <Leg d="M148 134c-3-16-2-26 2-36" x={154} y={82} turn={196} />
      <path fill={FUR} d={body} />
      <g stroke="none">
        <path fill={WHITE} d="M118 140c18-24 48-31 78-30 36 1 62 13 77 32-20 17-51 24-85 24-30 0-54-9-70-26z" />
        <path fill={STRIPE} d="M150 200l6-18c2-5 9-4 9 1v17zM184 200l2-18c1-6 8-6 9 0l3 18zM216 200l-2-16c0-6 7-7 9-2l8 16z" />
      </g>
      <path fill="none" d={body} />
      <Moving name="kick" x={256} y={148}>
        <Leg d="M256 148c2-18 10-32 20-42" x={285} y={92} turn={216} />
      </Moving>
      <Leg d="M176 146c-1-12 3-22 10-30" x={193} y={102} turn={206} />
      <Head x={78} y={140} tilt={-62} eyes={<HappyEyes />} />
    </g>
  );
}

/** Sleeps curled up. */
function TodayCat() {
  const body = 'M58 146C52 84 104 40 170 40s116 46 110 104c-4 38-40 56-110 56S62 186 58 146z';
  return (
    <>
      <path fill={FUR} d={body} />
      <path fill={STRIPE} stroke="none" d="M150 43l10 28c3 6 10 5 9-2l-3-28zM190 42l0 30c1 7 9 7 10 0l6-27zM230 56l-10 26c-1 7 6 9 10 3l16-20z" />
      <path fill="none" d={body} />
      <path fill="none" d="M204 176c-18-32 8-66 44-56" />
      <Tail d="M266 150c4 26-30 38-80 40-46 2-84-2-106-16" tip="M98 183c-7-2-13-5-18-9" />
      <Head x={104} y={128} tilt={-6} eyes={<SleepingEyes />} />
      <g fill="none" stroke="#9a9a9a" strokeWidth="5">
        <path className="cat-z" d="M196 20h10.4l-10.4 12h10.4" />
        <path className="cat-z" d="M222-6h15l-15 17h15" />
      </g>
    </>
  );
}

/** A detective with a magnifying glass. */
function SummaryCat() {
  return (
    <g transform="translate(22 0)">
      <Tail d="M72 194c-34 4-46-18-36-36" tip="M38 160l-2-2" />
      <SittingBody x={120} y={72} oneRaised />
      <Head x={120} y={72} eyes={<OpenEyes glint={[2, 1]} />}>
        <path fill={HAT} d="M-46-38c14 8 78 8 92 0 4 8-6 14-46 14s-50-6-46-14z" />
        <path fill={HAT} d="M-30-36c0-22 6-36 16-36 6 0 8 5 14 5s8-5 14-5c10 0 16 14 16 36-14 6-46 6-60 0z" />
        <path fill="var(--fill)" strokeWidth="4" d="M-29-46c14 6 44 6 58 0l1 10c-14 6-46 6-60 0z" />
      </Head>
      <Moving name="lens" x={150} y={160}>
        <path fill="none" strokeWidth="16" d="M178 98l26 36" />
        <path fill="none" stroke={HAT} strokeWidth="7" d="M178 98l26 36" />
        <circle cx="156" cy="72" r="30" fill="#e4f3f7" />
        <ellipse cx="154" cy="73" rx="13" ry="16" fill={LINE} stroke="none" />
        <circle cx="159" cy="66" r="5" fill={WHITE} stroke="none" />
        <path fill="none" stroke="#fff" strokeWidth="4" d="M136 62c2-6 6-9 11-11" />
        <Leg d="M150 160c14 8 26 4 38-6" x={201} y={138} turn={-140} />
      </Moving>
    </g>
  );
}

const POSES: Record<CatPose, () => ReactNode> = {
  year: YearCat, month: MonthCat, week: WeekCat, today: TodayCat, summary: SummaryCat,
};

export function Cat({ pose, caption = CAPTIONS[pose] }: { pose: CatPose; caption?: string }) {
  const Pose = POSES[pose];
  return (
    <div className="cat">
      <svg viewBox="0 0 320 236" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <g transform="translate(0 20)" stroke={LINE} strokeWidth="6">
          <Pose />
        </g>
      </svg>
      <p>{caption}</p>
    </div>
  );
}
