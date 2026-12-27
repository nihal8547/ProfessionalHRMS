import { useCallback } from 'react';
import { useParams } from 'react-router-dom';
import api from '@/lib/api';
import QrFullPage from '@/components/attendance/QrFullPage';

/** The QR code on its own page, for someone who is signed in. */
export default function QrCodePage() {
  const { placeId } = useParams();
  const load = useCallback(async () => (await api.get(`/attendance-qr/places/${placeId}/code`)).data.data, [placeId]);
  return <QrFullPage load={load} />;
}
