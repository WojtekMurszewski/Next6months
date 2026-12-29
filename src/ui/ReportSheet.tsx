import { useEffect, useState } from 'react';
import { buildReport, type ReportKind } from '../logic/report';
import type { DateStr, MonthStr } from '../logic/types';
import { Sheet } from './components';
import { useStore } from './hooks';
import { drawReport, periodTitle, reportFileName } from './reportImage';

const KINDS: [ReportKind, string][] = [['month', 'Miesiąc'], ['quarter', 'Kwartał'], ['year', 'Rok']];

/** Choosing the period, a preview, and saving the picture. It is drawn on the device and sent nowhere. */
export function ReportSheet({ month, today, onClose }: { month: MonthStr; today: DateStr; onClose: () => void }) {
  const { data } = useStore();
  const [kind, setKind] = useState<ReportKind>('month');
  const [image, setImage] = useState<{ kind: ReportKind; url: string } | null>(null);
  const [failed, setFailed] = useState(false);
  const report = buildReport(data, kind, month, today);
  const isEmpty = report.habits.length + report.weekly.length + report.yearGoals.length === 0;

  useEffect(() => {
    let isOld = false;
    let url = '';
    setFailed(false);
    setImage(null);
    drawReport(buildReport(data, kind, month, today), data.accent, today).then(
      (blob) => {
        if (isOld) return;
        url = URL.createObjectURL(blob);
        setImage({ kind, url });
      },
      () => !isOld && setFailed(true),
    );
    return () => {
      isOld = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [data, kind, month, today]);

  const title = periodTitle(kind, month);
  const ready = image?.kind === kind && !isEmpty ? image : null;
  return (
    <Sheet title="Raport" subtitle={title} onClose={onClose}>
      <div className="report">
        <div className="segments" role="group" aria-label="Okres">
          {KINDS.map(([key, label]) => (
            <button key={key} type="button" aria-pressed={kind === key} onClick={() => setKind(key)}>{label}</button>
          ))}
        </div>
        <div className="report-preview" aria-busy={!ready && !isEmpty}>
          {ready && <img src={ready.url} alt={`Podgląd raportu: ${title}`} />}
          {isEmpty && <p className="empty">W tym okresie nie ma jeszcze żadnych wyników.</p>}
          {failed && <p className="empty">Nie udało się przygotować raportu. Zamknij okno i spróbuj ponownie.</p>}
        </div>
        {ready ? (
          <a className="button primary" href={ready.url} download={reportFileName(kind, month)}>Pobierz</a>
        ) : (
          <button type="button" className="button primary" disabled>Pobierz</button>
        )}
      </div>
    </Sheet>
  );
}
