import { useCallback } from 'react';
import { useParams } from 'react-router-dom';
import api from '@/lib/api';
import { LoadCode } from '@/components/attendance/LiveQrCode';
import QrFullPage from '@/components/attendance/QrFullPage';

/** The QR code on its own page, for someone who is signed in. */
export default function QrCodePage() {
  const { placeId } = useParams();
  const load = useCallback<LoadCode>(async (shown, signal) => (await api.get(`/attendance-qr/places/${placeId}/code`, { params: { shown }, signal })).data.data, [placeId]);
  return <QrFullPage load={load} />;
}
