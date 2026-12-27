import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Image, View } from 'react-native';
import { del, fileUrl } from '../../lib/api';
import { useRequests, useSend } from '../../lib/data';
import { useUi } from '../../lib/prefs';
import { dayOf } from '../../lib/time';
import { fullDate, KIND_ICON, money, requestLines, STATE } from '../../lib/words';
import { Btn, Card, Chip, Empty, errorText, Facts, goBack, Loading, Notice, Screen, Square, Txt } from '../../ui/kit';

const NOTE = { LEAVE: 'Reason', LOAN: 'Reason', EXPENSE: 'What it was', OVERTIME: 'What you did', LETTER: 'For', TIMEFIX: 'Your words to HR' };

export default function RequestPage() {
  const { c, t } = useUi();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error, refetch } = useRequests();
  const [sure, setSure] = useState(false);
  const r = data?.find((x) => x.id === id);
  const cancel = useSend(() => del(`/app/requests/${r!.kind.toLowerCase()}/${id}`), goBack);

  if (!r) {
    return (
      <Screen title={t('Request')} back onRefresh={refetch}>
        {data ? <Empty icon="list" title={t('This request is not here any more')} /> : <Loading error={error} retry={refetch} />}
      </Screen>
    );
  }
  const [title, sub] = requestLines(t, r);
  const state = STATE[r.state];
  const waiting = r.state === 'WAITING';
  return (
    <Screen
      title={t('Request')} back onRefresh={refetch}
      foot={!waiting ? undefined : sure ? (
        <>
          <Txt center weight={500}>{t('Take this request back? HR will not see it any more.')}</Txt>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Btn kind="sec" onPress={() => setSure(false)} style={{ flex: 1 }}>{t('Keep it')}</Btn>
            <Btn kind="bad" busy={cancel.isPending} onPress={() => cancel.mutate(undefined)} style={{ flex: 1 }}>{t('Take it back')}</Btn>
          </View>
        </>
      ) : <Btn kind="bad" onPress={() => setSure(true)}>{t('Take this request back')}</Btn>}
    >
      <Card style={{ alignItems: 'center', gap: 10, paddingVertical: 26 }}>
        <Square icon={KIND_ICON[r.kind]} size={64} />
        <Txt heading size={22} weight={600} center>{title}</Txt>
        <Txt mut center>{sub}</Txt>
        <Chip tone={state?.tone}>{t(state?.word || r.state)}</Chip>
      </Card>
      {cancel.error ? <Notice tone="bad">{t(errorText(cancel.error))}</Notice> : null}
      <Facts
        rows={[
          [t('Sent'), fullDate(t, dayOf(r.sentAt))],
          ...(r.kind === 'LOAN' && r.state === 'APPROVED' ? [[t('Still to pay'), `${money(r.left!)} QAR`] as [string, string]] : []),
          ...(r.kind === 'TIMEFIX' ? [[t('What is wrong?'), t(r.type!)] as [string, string]] : []),
          ...(r.note ? [[t(NOTE[r.kind]), r.note] as [string, string]] : [])
        ]}
      />
      {r.file ? (
        <Card><Txt weight={500}>{t('Photo you added')}</Txt><Image source={{ uri: fileUrl(r.file) }} accessibilityLabel={t('Photo you added')} resizeMode="contain" style={{ width: '100%', height: 260, borderRadius: 14, backgroundColor: c.neutral }} /></Card>
      ) : null}
      {r.kind === 'LETTER' && r.state === 'READY' && r.letterId ? <Btn icon="doc" onPress={() => router.push(`/letter/${r.letterId}`)}>{t('Open the letter')}</Btn> : null}
      {waiting && <Txt size={14} mut center>{t('HR sees this now. You get news when it is answered.')}</Txt>}
    </Screen>
  );
}
