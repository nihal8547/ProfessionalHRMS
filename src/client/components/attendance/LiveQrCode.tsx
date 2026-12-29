import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ShownCode {
  id: string;
  place: string;
  qr: string;
  changesInMs: number;
  lastScan: { id: string; name: string; action: string; time: string } | null;
}

/** Asks for the code. With `shown`, the server answers only when that code was used or is due to change. */
export type LoadCode = (shown: string | undefined, signal: AbortSignal) => Promise<ShownCode>;

const RETRY_MS = 1500;
/** Longer than this past the due time means the connection is gone. */
const LATE_MS = 5000;

/** The attendance code, kept fresh: it changes every 15 seconds and right after someone scans it. */
export default function LiveQrCode({ load, big = false }: { load: LoadCode; big?: boolean }) {
  const [shown, setShown] = useState<(ShownCode & { changesAt: number }) | null>(null);
  const [error, setError] = useState('');
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    let request: AbortController;
    const run = async (current?: ShownCode) => {
      let next: ShownCode | undefined;
      request = new AbortController();
      const tooLate = setTimeout(() => request.abort(), current ? current.changesInMs + LATE_MS : 15_000);
      try {
        next = await load(current?.id, request.signal);
        if (stopped) return;
        setShown({ ...next, changesAt: Date.now() + next.changesInMs });
        setError('');
      } catch (err: any) {
        if (stopped) return;
        // An old code would only be refused, so take it off the screen.
        setShown(null);
        setError(err.response?.data?.message || 'No connection. The code comes back by itself.');
      } finally {
        clearTimeout(tooLate);
      }
      setNow(Date.now());
      timer = setTimeout(() => run(next), next ? 50 : RETRY_MS);
    };
    run();
    const clock = setInterval(() => setNow(Date.now()), 500);
    return () => { stopped = true; request.abort(); clearTimeout(timer); clearInterval(clock); };
  }, [load]);

  const seconds = shown ? Math.max(0, Math.ceil((shown.changesAt - now) / 1000)) : 0;
  const last = shown?.lastScan;

  return (
    <div className={cn('flex w-full flex-col items-center text-center', big ? 'gap-6' : 'gap-4')}>
      <div className={cn('flex w-full items-center justify-center rounded-2xl bg-white', big ? 'max-w-[min(86vw,60vh)] p-6 sm:p-8' : 'max-w-[300px] p-5')} style={{ aspectRatio: '1' }}>
        {shown
          ? <QRCodeSVG value={shown.qr} level="M" className="h-full w-full" role="img" aria-label={`Attendance code for ${shown.place}`} />
          : <p role={error ? 'alert' : 'status'} className="text-base text-[#0B3B3F]">{error || 'Getting the code…'}</p>}
      </div>
      <p className={cn('tabular-nums', big ? 'text-xl' : 'text-sm text-muted-foreground')}>
        {shown ? `New code in ${seconds} ${seconds === 1 ? 'second' : 'seconds'}` : '\u00a0'}
      </p>
      <p aria-live="polite" className={cn('flex items-center justify-center gap-2 font-medium', big ? 'min-h-[36px] text-2xl' : 'min-h-[24px] text-base')}>
        {last && <><Check className="h-5 w-5 shrink-0" />{last.name} {last.action === 'CLOCK_IN' ? 'came in' : 'left'} at {last.time}</>}
      </p>
    </div>
  );
}
