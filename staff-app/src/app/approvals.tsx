import { useState } from 'react';
import { Linking, View } from 'react-native';
import { fileUrl, post } from '../lib/api';
import { useApprovals, useSend } from '../lib/data';
import { useUi } from '../lib/prefs';
import { clock } from '../lib/time';
import type { Approval, Request } from '../lib/types';
import { requestLines } from '../lib/words';
import { Avatar, Btn, Card, Empty, errorText, Loading, Notice, Screen, TextLink, Txt } from '../ui/kit';

export default function Approvals() {
  const { t } = useUi();
  const { data, error, refetch } = useApprovals();
  const [note, setNote] = useState('');
  return (
    <Screen title={data?.length ? t('{n} wait for you', { n: data.length }) : t('Approvals')} back onRefresh={refetch}>
      {note ? <Notice tone="ok" icon="check">{note}</Notice> : null}
      {!data ? <Loading error={error} retry={refetch} /> : data.length === 0 ? <Empty icon="check" title={t('Nothing waits for you')}>{t('New requests from staff show here.')}</Empty>
        : data.map((a) => <Ask key={a.id} ask={a} done={setNote} />)}
    </Screen>
  );
}

/** The HRMS sends the saved record itself. This gives it the shape of the person's own request list, so both read the same. */
const asRequest = ({ id, type, details, date, raw }: Approval): Request => {
  const day = (value?: string) => value?.slice(0, 10);
  return {
    id, kind: type, state: 'WAITING', sentAt: date, type: raw.leaveType || raw.category || (type === 'LOAN' ? raw.type : details),
    days: Number(raw.daysRequested), from: day(raw.startDate || raw.claimDate || raw.date), to: day(raw.endDate), amount: Number(raw.totalAmount ?? raw.amount),
    months: raw.installments, monthly: Number(raw.monthlyDeduction), minutes: Math.round(Number(raw.hours) * 60),
    in: raw.checkIn && clock(raw.checkIn), out: raw.checkOut && clock(raw.checkOut)
  };
};

function Ask({ ask, done }: { ask: Approval; done: (text: string) => void }) {
  const { t } = useUi();
  const [sure, setSure] = useState(false);
  const name = `${ask.employee.firstName} ${ask.employee.lastName}`;
  const send = useSend((action: 'APPROVE' | 'REJECT') => post(`/approvals/${ask.type}/${ask.id}/action`, { action }), (_, action) => done(t(action === 'APPROVE' ? 'Approved for {name}' : 'Declined for {name}', { name })));
  const paper = ask.raw.attachmentUrl || ask.raw.receiptUrl;
  const letter = ask.type === 'LETTER';
  const [title, sub] = requestLines(t, asRequest(ask));
  const why = [ask.type === 'TIMEFIX' && t(ask.raw.reason), letter ? t('For {name}', { name: ask.raw.addressee }) : ask.raw.description || (ask.type !== 'TIMEFIX' && ask.raw.reason), ask.raw.note].filter(Boolean).join('. ');
  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Avatar name={name} photo={ask.employee.profileImageUrl} />
        <View style={{ flex: 1 }}><Txt size={16} weight={500}>{name}</Txt><Txt size={14} mut>{`${ask.employee.empCode}, ${ask.employee.department}`}</Txt></View>
      </View>
      <View><Txt size={20} weight={600}>{title}</Txt><Txt>{sub}</Txt></View>
      {why ? <Txt mut>{why}</Txt> : null}
      {paper ? <TextLink onPress={() => Linking.openURL(fileUrl(paper)!)}>{t('See the photo they added')}</TextLink> : null}
      {letter && <Notice icon="doc">{t('Write this letter in the HRMS on a computer, on the Letters page.')}</Notice>}
      {send.error ? <Notice tone="bad">{t(errorText(send.error))}</Notice> : null}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {sure ? (
          <>
            <Btn kind="sec" onPress={() => setSure(false)} style={{ flex: 1 }}>{t('Go back')}</Btn>
            <Btn kind="bad" busy={send.isPending} onPress={() => send.mutate('REJECT')} style={{ flex: 1 }}>{t('Yes, decline')}</Btn>
          </>
        ) : (
          <>
            {!letter && <Btn icon="check" busy={send.isPending} onPress={() => send.mutate('APPROVE')} style={{ flex: 2 }}>{t('Approve')}</Btn>}
            <Btn kind="bad" disabled={send.isPending} onPress={() => setSure(true)} style={{ flex: 1 }}>{t('Decline')}</Btn>
          </>
        )}
      </View>
    </Card>
  );
}
