import { router } from 'expo-router';
import { View } from 'react-native';
import { useMe, useRequests } from '../lib/data';
import { useUi } from '../lib/prefs';
import { today } from '../lib/time';
import { number } from '../lib/words';
import { Big, Btn, Card, Empty, Loading, Screen, Title, Txt } from '../ui/kit';
import { RequestRows } from '../ui/request-rows';

export default function Leave() {
  const { c, t } = useUi();
  const me = useMe();
  const requests = useRequests();
  const leave = me.data?.leave;
  const mine = requests.data?.filter((r) => r.kind === 'LEAVE');
  const part = leave && leave.left > 0 ? leave.left / (leave.left + leave.used) : 0;
  return (
    <Screen title={t('My leave')} back onRefresh={() => Promise.all([me.refetch(), requests.refetch()])}>
      {leave ? (
        <Card color={c.deep}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10 }}><Big size={56} color={c.white}>{number(leave.left)}</Big><Txt size={18} color={c.white}>{t('days left')}</Txt></View>
          <View aria-hidden style={{ height: 14, borderRadius: 7, backgroundColor: c.deep2, overflow: 'hidden' }}><View style={{ width: `${part * 100}%`, height: 14, borderRadius: 7, backgroundColor: c.gold }} /></View>
          <Txt color={c.pale}>{t(leave.used === 1 ? '{n} day used in {year}' : '{n} days used in {year}', { n: number(leave.used), year: today().slice(0, 4) })}</Txt>
        </Card>
      ) : <Loading error={me.error} retry={me.refetch} />}
      <Btn icon="plus" onPress={() => router.push('/ask/leave')}>{t('Ask for leave')}</Btn>
      <Title>{t('My requests')}</Title>
      {!mine ? <Loading error={requests.error} retry={requests.refetch} /> : mine.length ? <RequestRows list={mine} /> : <Empty icon="plane" title={t('No leave asked yet')} />}
      <Txt size={14} mut>{t('You can take back a request while it is waiting.')}</Txt>
    </Screen>
  );
}
