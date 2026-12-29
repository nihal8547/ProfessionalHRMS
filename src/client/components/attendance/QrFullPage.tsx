import { useCallback, useState } from 'react';
import { Logo, Sadu } from '@/components/ui';
import LiveQrCode, { LoadCode } from './LiveQrCode';

/** Full page around the code, made to be read from a tablet or TV at the door. */
export default function QrFullPage({ load }: { load: LoadCode }) {
  const [place, setPlace] = useState('');
  const loadAndName = useCallback<LoadCode>(async (shown, signal) => {
    const next = await load(shown, signal);
    setPlace(next.place);
    return next;
  }, [load]);

  return (
    <div className="flex min-h-screen flex-col bg-sidebar text-white">
      <div className="px-6 py-4"><Logo /></div>
      <Sadu height={12} />
      <main className="flex flex-1 flex-col items-center justify-center gap-6 px-4 py-6">
        <div className="text-center">
          <h1 className="text-3xl font-medium sm:text-4xl">{place || 'Attendance'}</h1>
          <p className="mt-2 text-lg text-sidebar-text">Scan with the phone app to come in or leave</p>
        </div>
        <LiveQrCode load={loadAndName} big />
      </main>
    </div>
  );
}
