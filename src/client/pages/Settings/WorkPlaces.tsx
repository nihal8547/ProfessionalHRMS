import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy, LocateFixed, MapPin, MonitorSmartphone, Pencil, Plus, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import api from '@/lib/api';
import { useToast } from '@/hooks/useToast';
import { Button, CheckRow, Dialog, EmptyState, Field, IconAction, LoadingState, Note, PageHeader, Panel, Table, inputClass, textAction } from '@/components/ui';

interface Place { id: string; name: string; latitude: number; longitude: number; radiusM: number; hasScreenLink: boolean }
interface Refused { id: string; name: string; empCode: string; place: string | null; reason: string; distanceM: number | null; at: string }

const REASON: Record<string, string> = {
  OUTSIDE: 'Not at the work place',
  FAKE_LOCATION: 'False location app',
  WRONG_COMPANY: "Another company's code",
};
const away = (m: number) => (m < 1000 ? `${m} m away` : `${(m / 1000).toFixed(1)} km away`);
const errorOf = (err: any) => err.response?.data?.message || 'Please try again.';

export default function WorkPlaces() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [editing, setEditing] = useState<Place | 'new' | null>(null);
  const [link, setLink] = useState<{ place: string; url: string } | null>(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ['attendance-qr', 'setup'],
    queryFn: async () => (await api.get('/attendance-qr/setup')).data.data as { qrOnly: boolean; places: Place[] },
  });
  const { data: refused = [] } = useQuery({
    queryKey: ['attendance-qr', 'refused'],
    queryFn: async () => (await api.get('/attendance-qr/refused')).data.data as Refused[],
  });

  const run = useMutation({
    mutationFn: (work: () => Promise<unknown>) => work(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['attendance-qr'] }),
    onError: (err: any) => toast({ title: 'Not saved', description: errorOf(err), type: 'error' }),
  });

  const makeLink = (place: Place) => {
    if (place.hasScreenLink && !window.confirm('Make a new link? The screen that uses the old link will stop.')) return;
    run.mutate(async () => {
      const { key } = (await api.post(`/attendance-qr/places/${place.id}/screen-key`)).data.data;
      setLink({ place: place.name, url: `${window.location.origin}/qr-screen#${key}` });
    });
  };

  const places = data?.places || [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Work places"
        description="Staff can scan the attendance QR code only near these places."
        actions={<Button onClick={() => setEditing('new')} disabled={!data}><Plus className="h-[18px] w-[18px]" />Add a place</Button>}
      />

      {isLoading ? <LoadingState /> : error ? (
        <EmptyState title="Work places did not load">{errorOf(error)}</EmptyState>
      ) : (
        <>
          <Panel>
            {places.length === 0 ? (
              <EmptyState title="No work place yet" action={<Button onClick={() => setEditing('new')}>Add a place</Button>}>
                Add your office or site, and the QR code on the attendance page starts to work.
              </EmptyState>
            ) : (
              <ul>
                {places.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-border py-3.5 first:pt-0 last:border-b-0 last:pb-0">
                    <MapPin className="h-5 w-5 shrink-0 text-primary" />
                    <div className="min-w-0 flex-[1_1_220px]">
                      <p className="font-medium">{p.name}</p>
                      <p className="text-sm text-muted-foreground">
                        Within {p.radiusM} m of{' '}
                        <a className="text-primary hover:underline" target="_blank" rel="noopener noreferrer" href={`https://www.google.com/maps?q=${p.latitude},${p.longitude}`}>this point on the map</a>
                      </p>
                    </div>
                    <span className="flex flex-wrap items-center">
                      <button type="button" className={textAction} disabled={run.isPending} onClick={() => makeLink(p)}><MonitorSmartphone className="h-4 w-4" />{p.hasScreenLink ? 'New gate screen link' : 'Gate screen link'}</button>
                      {p.hasScreenLink && (
                        <button type="button" className={textAction} disabled={run.isPending} onClick={() => window.confirm(`Turn off the gate screen at ${p.name}?`) && run.mutate(() => api.delete(`/attendance-qr/places/${p.id}/screen-key`))}>Turn off screen</button>
                      )}
                      <IconAction label={`Change ${p.name}`} onClick={() => setEditing(p)}><Pencil /></IconAction>
                      <IconAction danger label={`Delete ${p.name}`} disabled={run.isPending} onClick={() => window.confirm(`Delete ${p.name}? Attendance already saved stays.`) && run.mutate(() => api.delete(`/attendance-qr/places/${p.id}`))}><Trash2 /></IconAction>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Punch button">
            <CheckRow
              label="Take attendance by QR code only"
              hint="The punch button on the web and in the phone app stops working. It does not check where the person is. HR can still add attendance for someone without a phone."
              checked={Boolean(data?.qrOnly)}
              disabled={run.isPending}
              onChange={(e) => { const qrOnly = e.target.checked; run.mutate(() => api.put('/attendance-qr/settings', { qrOnly })); }}
            />
          </Panel>

          {refused.length > 0 && (
            <Panel title="Scans that were stopped" flush>
              <Table head={['Who', 'Why', 'Work place', 'When']}>
                {refused.map((r) => (
                  <tr key={r.id}>
                    <td>{r.name}<span className="block text-xs text-muted-foreground">{r.empCode}</span></td>
                    <td>{REASON[r.reason] || r.reason}{r.reason === 'OUTSIDE' && r.distanceM != null && <span className="block text-xs text-muted-foreground">{away(r.distanceM)}</span>}</td>
                    <td>{r.place || '-'}</td>
                    <td className="tabular-nums">{format(new Date(r.at), 'd MMM, HH:mm')}</td>
                  </tr>
                ))}
              </Table>
            </Panel>
          )}
        </>
      )}

      {editing && (
        <PlaceForm
          place={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); queryClient.invalidateQueries({ queryKey: ['attendance-qr'] }); }}
        />
      )}

      {link && (
        <Dialog
          onClose={() => setLink(null)}
          title={`Gate screen for ${link.place}`}
          description="Open this link on the tablet or TV at the gate. It shows only the QR code and needs no login."
          footer={<Button onClick={() => setLink(null)}>Done</Button>}
        >
          <div className="space-y-4">
            <div className="flex gap-2">
              <input readOnly aria-label="Link" value={link.url} onFocus={(e) => e.target.select()} className={inputClass} />
              <Button variant="outline" onClick={() => navigator.clipboard.writeText(link.url).then(() => toast({ title: 'Link copied', type: 'success' }))}><Copy className="h-[18px] w-[18px]" />Copy</Button>
            </div>
            <Note tone="wait">Copy it now. We do not show this link again, but you can make a new one.</Note>
          </div>
        </Dialog>
      )}
    </div>
  );
}

function PlaceForm({ place, onClose, onSaved }: { place: Place | null; onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState(place?.name || '');
  const [point, setPoint] = useState(place ? `${place.latitude}, ${place.longitude}` : '');
  const [radius, setRadius] = useState(String(place?.radiusM || 100));
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<'locating' | 'saving' | null>(null);

  const findMe = () => {
    setError('');
    if (!navigator.geolocation) return setError('This browser cannot find your location. Type it instead.');
    setBusy('locating');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setPoint(`${coords.latitude.toFixed(6)}, ${coords.longitude.toFixed(6)}`);
        setNote(`Found within about ${Math.round(coords.accuracy)} m.${coords.accuracy > 100 ? ' That is not exact. Use a phone at the work place, or copy the point from Google Maps.' : ''}`);
        setBusy(null);
      },
      () => { setError('We could not get your location. Allow it in the browser, or type it instead.'); setBusy(null); },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const found = point.trim().match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
    if (!found) return setError('Write the location as two numbers with a comma, like 25.285447, 51.531040.');
    setBusy('saving');
    setError('');
    const body = { name, latitude: Number(found[1]), longitude: Number(found[2]), radiusM: Number(radius) };
    try {
      await (place ? api.put(`/attendance-qr/places/${place.id}`, body) : api.post('/attendance-qr/places', body));
      onSaved();
    } catch (err: any) {
      setError(err.response?.status === 409 ? 'You already have a work place with this name.' : errorOf(err));
      setBusy(null);
    }
  };

  return (
    <Dialog onClose={onClose} title={place ? `Change ${place.name}` : 'Add a work place'}>
      <form onSubmit={save} className="space-y-5">
        <Field label="Name"><input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} placeholder="Main office" maxLength={80} required autoFocus /></Field>
        <div>
          <Field label="Location" hint={note || 'Stand at the work place and use your location, or right-click the place in Google Maps and copy the two numbers.'}>
            <input className={inputClass} value={point} onChange={(e) => { setPoint(e.target.value); setNote(''); }} placeholder="25.285447, 51.531040" required />
          </Field>
          <Button type="button" variant="outline" className="mt-3" onClick={findMe} isLoading={busy === 'locating'}><LocateFixed className="h-[18px] w-[18px]" />Use my location</Button>
        </div>
        <Field label="How far away can staff scan? (metres)" hint="100 suits most offices. Phones are less exact inside buildings, so a very small number can stop people who are there.">
          <input type="number" min={30} max={5000} step={1} className={inputClass} value={radius} onChange={(e) => setRadius(e.target.value)} required />
        </Field>
        {error && <p role="alert" className="text-sm text-bad-foreground">{error}</p>}
        <div className="flex justify-end gap-2.5">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" isLoading={busy === 'saving'}>Save place</Button>
        </div>
      </form>
    </Dialog>
  );
}
