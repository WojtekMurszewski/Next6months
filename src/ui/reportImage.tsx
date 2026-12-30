import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { mix, textOn } from '../logic/color';
import {
  KEPT_PERCENT, isKept, type GoalReport, type HabitReport, type MonthPart, type Report, type ReportKind,
  type WeeklyReport,
} from '../logic/report';
import type { DateStr, MonthStr } from '../logic/types';
import { ICONS, accentShades, appearanceOf, shades, type ItemKind } from './appearance';
import { daysText, longDate, monthName, monthShort, monthTitle, percent, shortDate, weekRange } from './format';

/** Always the light look, whatever the theme of the app. */
const C = { page: '#f5f5f5', card: '#ffffff', text: '#1b1b1b', muted: '#5e5e5e', empty: '#e2e2e2', line: '#d0d0d0' };
const FONT = 'system-ui, Roboto, "Segoe UI", sans-serif';
/** Everything is laid out in units; the picture has twice as many pixels. */
const WIDTH = 540;
const SCALE = 2;
const EDGE = 20;
const PAD = 16;
const LEFT = EDGE + PAD;
const INNER = WIDTH - 2 * LEFT;
const ICON = 36;
const ROMAN = ['I', 'II', 'III', 'IV'];
/** Dates of more ticks without a note would only be a wall of numbers. */
const MAX_DATES = 12;

const quarterOf = (month: MonthStr) => Math.ceil(Number(month.slice(5)) / 3);

/** "Grudzień 2026", "IV kwartał 2026" or "Rok 2026" */
export function periodTitle(kind: ReportKind, month: MonthStr): string {
  if (kind === 'month') return monthTitle(month);
  const year = month.slice(0, 4);
  return kind === 'quarter' ? `${ROMAN[quarterOf(month) - 1]} kwartał ${year}` : `Rok ${year}`;
}

export function reportFileName(kind: ReportKind, month: MonthStr): string {
  const year = month.slice(0, 4);
  const period = kind === 'month' ? month : kind === 'quarter' ? `${year}-kw${quarterOf(month)}` : year;
  return `next6months-${period}.png`;
}

type Icons = Map<string, HTMLImageElement>;
type Ctx = CanvasRenderingContext2D;

/** Pictures of all icons used, each in its colour. */
async function loadIcons(items: { key: string; icon: keyof typeof ICONS; color: string }[]): Promise<Icons> {
  const box = document.createElement('div');
  const root = createRoot(box);
  const icons: Icons = new Map();
  try {
    for (const { key, icon, color } of items) {
      const { Icon } = ICONS[icon];
      flushSync(() => root.render(<Icon size={ICON * SCALE} color={color} />));
      const image = new Image();
      image.src = `data:image/svg+xml,${encodeURIComponent(box.innerHTML)}`;
      await image.decode();
      icons.set(key, image);
    }
  } finally {
    root.unmount();
  }
  return icons;
}

function rect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string, outline?: string) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (!outline) return;
  ctx.beginPath();
  ctx.roundRect(x + 0.5, y + 0.5, w - 1, h - 1, r);
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1;
  ctx.stroke();
}

interface TextStyle { size: number; weight?: number; color?: string; align?: CanvasTextAlign; font?: string }

function write(ctx: Ctx, text: string, x: number, y: number, style: TextStyle) {
  ctx.font = `${style.weight ?? 400} ${style.size}px ${style.font ?? FONT}`;
  ctx.fillStyle = style.color ?? C.text;
  ctx.textAlign = style.align ?? 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

/** Breaks the text into lines, also inside a word that is longer than a line. */
function wrap(ctx: Ctx, text: string, width: number, size: number, weight = 400): string[] {
  ctx.font = `${weight} ${size}px ${FONT}`;
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const longer = line ? `${line} ${word}` : word;
    if (ctx.measureText(longer).width <= width) {
      line = longer;
      continue;
    }
    if (line) lines.push(line);
    line = '';
    for (const char of word) {
      if (ctx.measureText(line + char).width > width) {
        lines.push(line);
        line = '';
      }
      line += char;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function check(ctx: Ctx, x: number, y: number, size: number, color: string) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + size * 0.35, y + size * 0.35);
  ctx.lineTo(x + size, y - size * 0.4);
  ctx.strokeStyle = color;
  ctx.lineWidth = size / 4;
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.stroke();
}

const lookOf = (item: { icon?: string; color?: string }, kind: ItemKind) => {
  const { icon, color } = appearanceOf(item, kind);
  return { icon, ...shades(color, 'light') };
};
type Look = ReturnType<typeof lookOf>;

/** Icon, name in as many lines as needed, and the result on the right. Returns the height. */
function drawHead(ctx: Ctx, icons: Icons, y: number, item: { id: string; name: string }, look: Look, result: string, kept: boolean) {
  rect(ctx, LEFT, y, ICON, ICON, 11, look.fill, look.edge === look.fill ? undefined : look.edge);
  const image = icons.get(item.id);
  if (image) ctx.drawImage(image, LEFT + 8, y + 8, ICON - 16, ICON - 16);
  write(ctx, result, LEFT + INNER, y + ICON / 2, { size: 18, weight: 700, align: 'right' });
  const resultWidth = ctx.measureText(result).width;
  if (kept) check(ctx, LEFT + INNER - resultWidth - 22, y + ICON / 2, 13, look.ink);
  const lines = wrap(ctx, item.name, INNER - ICON - 12 - resultWidth - 34, 16, 600);
  const height = Math.max(ICON, lines.length * 21);
  lines.forEach((line, i) =>
    write(ctx, line, LEFT + ICON + 12, y + ICON / 2 + (i - (Math.min(lines.length, 2) - 1) / 2) * 21, { size: 16, weight: 600 }));
  return Math.max(height, ICON / 2 + (lines.length - (Math.min(lines.length, 2) - 1) / 2) * 21 - 10);
}

/** Days of a month next to each other; always 31 places, so that months line up. */
function drawDays(ctx: Ctx, x: number, y: number, width: number, height: number, cells: string[], look: Look, numbers: boolean) {
  const step = (width + 2) / 31;
  cells.forEach((state, i) => {
    const cellX = x + i * step;
    if (state === 'off') rect(ctx, cellX, y, step - 2, height, 3, C.card, C.empty);
    else if (state === 'open') rect(ctx, cellX, y, step - 2, height, 3, C.card, look.ink);
    else rect(ctx, cellX, y, step - 2, height, 3, state === 'done' ? look.ink : C.empty);
    if (numbers) {
      write(ctx, String(i + 1), cellX + step / 2 - 1, y + height / 2 + 0.5, {
        size: 8, align: 'center', color: state === 'done' ? look.onInk : C.muted,
      });
    }
  });
}

/** Fields of equal width, darker with a better result. */
function drawFields(ctx: Ctx, y: number, look: Look, fields: { label: string; ratio: number | null; text: string }[]) {
  const step = (INNER + 4) / fields.length;
  fields.forEach(({ label, ratio, text }, i) => {
    const x = LEFT + i * step;
    const fill = ratio === null ? C.card : mix(C.empty, look.ink, Math.min(1, ratio));
    rect(ctx, x, y, step - 4, 24, 6, fill, ratio === null ? C.empty : undefined);
    if (ratio !== null) write(ctx, text, x + step / 2 - 2, y + 12.5, { size: 10.5, weight: 600, align: 'center', color: textOn(fill) });
    write(ctx, label, x + step / 2 - 2, y + 33, { size: 9.5, align: 'center', color: C.muted });
  });
  return 38;
}

const monthFields = (months: MonthPart[]) =>
  months.map((m) => ({ label: monthShort(m.month), ratio: m.ratio, text: m.ratio === null ? '' : percent(m.ratio) }));

function drawHabit(ctx: Ctx, icons: Icons, y: number, report: Report, { habit, ratio, months }: HabitReport) {
  const look = lookOf(habit, 'habit');
  let height = drawHead(ctx, icons, y, habit, look, percent(ratio), isKept(ratio)) + 8;
  if (report.kind === 'year') return height + drawFields(ctx, y + height, look, monthFields(months));
  if (report.kind === 'month') {
    drawDays(ctx, LEFT, y + height, INNER, 20, months[0]!.cells, look, true);
    return height + 20;
  }
  for (const { month, cells } of months) {
    write(ctx, monthShort(month), LEFT, y + height + 7, { size: 11, color: C.muted });
    drawDays(ctx, LEFT + 30, y + height, INNER - 30, 13, cells, look, false);
    height += 17;
  }
  return height - 4;
}

function drawWeekly(ctx: Ctx, icons: Icons, y: number, report: Report, { goal, ratio, weeks, months }: WeeklyReport) {
  const look = lookOf(goal, 'weekly');
  const height = drawHead(ctx, icons, y, goal, look, percent(ratio), isKept(ratio)) + 8;
  if (report.kind === 'year') return height + drawFields(ctx, y + height, look, monthFields(months));
  return height + drawFields(ctx, y + height, look, weeks.map(({ start, done, target }) => ({
    label: report.kind === 'month' ? weekRange(start) : shortDate(start),
    ratio: target === null ? null : done / target,
    text: `${done}/${target}`,
  })));
}

function drawGoal(ctx: Ctx, icons: Icons, y: number, kind: ReportKind, { goal, count, isCompleted, entries }: GoalReport) {
  const isMonthly = 'month' in goal;
  const look = lookOf(goal, isMonthly ? 'month' : 'year');
  // A longer report has goals of several months.
  const name = isMonthly && kind !== 'month' ? `${monthName(goal.month)}: ${goal.title}` : goal.title;
  let height = drawHead(ctx, icons, y, { id: goal.id, name }, look, `${count}/${goal.target}`, isCompleted) + 8;
  rect(ctx, LEFT, y + height, INNER, 8, 4, C.empty);
  rect(ctx, LEFT, y + height, INNER * Math.min(1, count / goal.target), 8, 4, look.ink);
  height += 8;
  const line = (text: string, x: number, color: string) => {
    height += 19;
    write(ctx, text, x, y + height - 6, { size: 13, color });
  };
  height += 3;
  for (const { date, note } of entries) {
    if (!note) continue;
    write(ctx, shortDate(date), LEFT, y + height + 13, { size: 13, weight: 600, color: C.muted });
    for (const text of wrap(ctx, note, INNER - 48, 13)) line(text, LEFT + 48, C.text);
  }
  const plain = entries.filter((e) => !e.note);
  if (plain.length > 0) {
    const text = plain.length > MAX_DATES ? `Odznaczenia w tym okresie: ${plain.length}` : `Odznaczone: ${plain.map((e) => shortDate(e.date)).join(', ')}`;
    for (const part of wrap(ctx, text, INNER, 13)) line(part, LEFT, C.muted);
  }
  return height;
}

/** Draws the whole report and returns its height; the first time only to learn the height. */
function draw(ctx: Ctx, icons: Icons, report: Report, accent: string, today: DateStr, fullHeight: number): number {
  const app = accentShades(accent, 'light');
  ctx.fillStyle = C.page;
  ctx.fillRect(0, 0, WIDTH, fullHeight);

  rect(ctx, 0, -20, WIDTH, 132, 20, app.fill, app.edge === app.fill ? undefined : C.line);
  write(ctx, 'Next6months', WIDTH / 2, 30, { size: 20, font: 'Righteous', align: 'center', color: app.onFill });
  write(ctx, periodTitle(report.kind, report.months[0]!), WIDTH / 2, 64, { size: 30, weight: 700, align: 'center', color: app.onFill });
  const range = report.kind === 'quarter' ? `${monthName(report.months[0]!)} – ${monthName(report.months[2]!).toLowerCase()}` : '';
  const state = report.isPartial ? `stan na ${longDate(today)}` : '';
  write(ctx, [range, state].filter(Boolean).join(', '), WIDTH / 2, 92, { size: 13, align: 'center', color: app.onFill });
  let y = 128;

  const facts: [string, string][] = [];
  if (report.kept.of > 0) facts.push([`${report.kept.count} z ${report.kept.of}`, 'utrzymane nawyki']);
  if (report.habitRatio !== null && report.habits.length > 0) facts.push([percent(report.habitRatio), 'nawyki dzienne']);
  if (report.weeklyRatio !== null && report.weekly.length > 0) facts.push([percent(report.weeklyRatio), 'cele tygodniowe']);
  if (report.longestStreak > 0) facts.push([daysText(report.longestStreak), 'najdłuższa seria']);
  if (facts.length > 0) {
    const step = (WIDTH - 2 * EDGE + 8) / facts.length;
    facts.forEach(([value, label], i) => {
      const x = EDGE + i * step;
      rect(ctx, x, y, step - 8, 68, 14, C.card);
      write(ctx, value, x + step / 2 - 4, y + 27, { size: 22, weight: 700, align: 'center' });
      write(ctx, label, x + step / 2 - 4, y + 51, { size: 12, align: 'center', color: C.muted });
    });
    y += 68;
  }

  const section = <T,>(title: string, items: T[], drawItem: (item: T, y: number) => number, highlight?: (item: T) => Look | null) => {
    if (items.length === 0) return;
    y += 30;
    write(ctx, title, EDGE + 4, y, { size: 17, weight: 700 });
    y += 18;
    for (const item of items) {
      // Measured first, as the card is under its content.
      const height = drawItem(item, -10_000) + 24;
      const look = highlight?.(item);
      rect(ctx, EDGE, y, WIDTH - 2 * EDGE, height, 14, look ? mix(C.card, look.fill, 0.16) : C.card, look?.ink);
      drawItem(item, y + 12);
      y += height + 8;
    }
    y -= 8;
  };
  section('Nawyki dzienne', report.habits, (item, at) => drawHabit(ctx, icons, at, report, item));
  section('Cele tygodniowe', report.weekly, (item, at) => drawWeekly(ctx, icons, at, report, item));
  const goalSection = (title: string, goals: GoalReport[], kind: ItemKind) =>
    section(title, goals, (item, at) => drawGoal(ctx, icons, at, report.kind, item),
      (item) => (item.isCompleted ? lookOf(item.goal, kind) : null));
  goalSection('Cele miesięczne', report.monthGoals, 'month');
  goalSection('Cele roczne', report.yearGoals, 'year');

  if (report.kept.of > 0) {
    y += 24;
    check(ctx, EDGE + 4, y, 10, C.muted);
    write(ctx, `utrzymany nawyk: co najmniej ${KEPT_PERCENT}%`, EDGE + 22, y, { size: 12, color: C.muted });
  }
  return y + 24;
}

/** The report as a PNG picture. */
export async function drawReport(report: Report, accent: string, today: DateStr): Promise<Blob> {
  await document.fonts.load('20px Righteous');
  const icons = await loadIcons([
    ...report.habits.map(({ habit }) => ({ item: habit, kind: 'habit' as const })),
    ...report.weekly.map(({ goal }) => ({ item: goal, kind: 'weekly' as const })),
    ...report.yearGoals.map(({ goal }) => ({ item: goal, kind: 'year' as const })),
    ...report.monthGoals.map(({ goal }) => ({ item: goal, kind: 'month' as const })),
  ].map(({ item, kind }) => {
    const look = lookOf(item, kind);
    return { key: item.id, icon: look.icon, color: look.onFill };
  }));
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No canvas');
  const height = Math.ceil(draw(ctx, icons, report, accent, today, 0));
  canvas.width = WIDTH * SCALE;
  canvas.height = height * SCALE;
  ctx.scale(SCALE, SCALE);
  draw(ctx, icons, report, accent, today, height);
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No picture'))), 'image/png'));
}
