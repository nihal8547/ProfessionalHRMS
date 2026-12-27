import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRequests } from '../../lib/data';
import { useUi } from '../../lib/prefs';
import { Card, Empty, k, Loading, Screen, Square, TextLink, Title, Txt } from '../../ui/kit';
import type { IconName } from '../../ui/icons';
import { RequestRows } from '../../ui/request-rows';

const ASK: [string, IconName, string][] = [
  ['Leave', 'plane', 'leave'], ['Overtime', 'clock', 'overtime'], ['Expense', 'cash', 'expense'],
  ['Loan or advance', 'chart', 'loan'], ['Letter', 'doc', 'letter'], ['Fix my time', 'edit', 'timefix']
];
const FIRST = 12;

export default function Requests() {
  const { t } = useUi();
  const { data, error, refetch } = useRequests();
  const [all, setAll] = useState(false);
  return (
    <Screen title={t('Requests')} onRefresh={refetch}>
      <View style={{ gap: 10 }}>
        {[0, 2, 4].map((at) => (
          <View key={at} style={{ flexDirection: 'row', gap: 10 }}>
            {ASK.slice(at, at + 2).map(([name, icon, kind]) => (
              <Pressable key={kind} role="link" onPress={() => router.push(`/ask/${kind}`)} style={({ pressed }) => [{ flex: 1 }, pressed && k.pressed]}>
                <Card pad={14} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flexGrow: 1 }}><Square icon={icon} /><Txt weight={500} style={{ flex: 1 }}>{t(name)}</Txt></Card>
              </Pressable>
            ))}
          </View>
        ))}
      </View>
      <Title>{t('Sent by me')}</Title>
      {!data ? <Loading error={error} retry={refetch} /> : data.length ? (
        <>
          <RequestRows list={all ? data : data.slice(0, FIRST)} />
          {!all && data.length > FIRST && <View style={{ alignItems: 'center', padding: 8 }}><TextLink onPress={() => setAll(true)}>{t('Show all {n}', { n: data.length })}</TextLink></View>}
        </>
      ) : <Empty icon="list" title={t('Nothing sent yet')}>{t('What you ask for shows here, with the answer from HR.')}</Empty>}
    </Screen>
  );
}
