import { useCallback, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { Choices, Dialog, EmptyState, LoadingState, textAction } from '@/components/ui';
import LiveQrCode, { LoadCode } from './LiveQrCode';

const buttonLink = 'inline-flex min-h-[46px] items-center gap-2 rounded-lg border border-input px-4 text-sm font-medium hover:bg-muted';

/** Small window on the attendance page with the QR code that staff scan. */
export default function QrCodeModal({ onClose }: { onClose: () => void }) {
  const { hasPermission } = useAuth();
  const [chosen, setChosen] = useState('');
  const { data, isLoading, error } = useQuery({
    queryKey: ['attendance-qr'],
    queryFn: async () => (await api.get('/attendance-qr')).data.data as { places: { id: string; name: string }[] },
  });
  const places = data?.places || [];
  const place = places.find((p) => p.id === chosen) || places[0];
  const placeId = place?.id;
  const load = useCallback<LoadCode>(async (shown, signal) => (await api.get(`/attendance-qr/places/${placeId}/code`, { params: { shown }, signal })).data.data, [placeId]);

  return (
    <Dialog
      onClose={onClose}
      title={place?.name || 'Attendance QR code'}
      description={place && 'Staff scan this with the phone app to come in or leave.'}
      footer={place && <a href={`/attendance/qr/${place.id}`} target="_blank" rel="noopener noreferrer" className={buttonLink}><ExternalLink className="h-[18px] w-[18px]" />Open as a page</a>}
    >
      {isLoading ? <LoadingState /> : error ? (
        <EmptyState title="The code did not load">{(error as any).response?.data?.message || 'Check your connection and try again.'}</EmptyState>
      ) : !place ? (
        <EmptyState title="Add a work place first" action={hasPermission('settings', 'write') && <Link to="/settings/work-places" className={textAction}>Add a work place</Link>}>
          The code works only near a place that you set.
        </EmptyState>
      ) : (
        <div className="space-y-5">
          {places.length > 1 && <Choices label="Work place" value={place.id} onChange={setChosen} options={places.map((p) => ({ value: p.id, label: p.name }))} />}
          <LiveQrCode key={place.id} load={load} />
        </div>
      )}
    </Dialog>
  );
}
