import { useCallback } from 'react';
import axios from 'axios';
import { LoadCode } from '@/components/attendance/LiveQrCode';
import QrFullPage from '@/components/attendance/QrFullPage';

/**
 * The QR code on a tablet or TV at the gate, with no login. The key sits after "#" in the link,
 * so browsers never put it in a request address or a server log.
 */
export default function QrGateScreen() {
  const load = useCallback<LoadCode>(async (shown, signal) => {
    const res = await axios.get(`${import.meta.env.VITE_API_URL || '/api/v1'}/attendance-qr/screen`, {
      headers: { 'x-screen-key': window.location.hash.slice(1) },
      params: { shown },
      signal,
    });
    return res.data.data;
  }, []);
  return <QrFullPage load={load} />;
}
