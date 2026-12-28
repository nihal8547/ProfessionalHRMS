import { router } from 'expo-router';
import { Linking } from 'react-native';
import { fileUrl } from '../lib/api';
import { usePapers } from '../lib/data';
import { useUi } from '../lib/prefs';
import { daysBetween, today } from '../lib/time';
import { fullDate, LETTER, PAPER } from '../lib/words';
import { Btn, Chip, Empty, Item, Loading, Notice, Rows, Screen, Square, Title } from '../ui/kit';

export default function Papers() {
  const { c, t } = useUi();
  const { data, error, refetch } = usePapers();
  if (!data) return <Screen title={t('My papers')} back><Loading error={error} retry={refetch} /></Screen>;
  const name = (d: { type: string; title: string | null }) => d.title || t(PAPER[d.type] || d.type);
  const soon = data.documents.filter((d) => daysBetween(today(), d.ends) <= 60).sort((a, b) => a.ends.localeCompare(b.ends))[0];
  const left = soon && daysBetween(today(), soon.ends);
  return (
    <Screen title={t('My papers')} back onRefresh={refetch}>
      {soon && (
        <Notice tone={left! < 0 ? 'bad' : 'wait'} title={left! < 0 ? t('{paper} has ended', { paper: name(soon) }) : t('{paper} ends in {n} days', { paper: name(soon), n: left! })}>{t('{date}. HR sees this too.', { date: fullDate(t, soon.ends) })}</Notice>
      )}
      <Title>{t('Personal')}</Title>
      {data.documents.length ? (
        <Rows>
          {data.documents.map((d, i) => {
            const days = daysBetween(today(), d.ends);
            return (
              <Item
                key={d.id} last={i === data.documents.length - 1} title={name(d)} sub={t(days < 0 ? 'Ended {date}' : 'Ends {date}', { date: fullDate(t, d.ends) })}
                lead={<Square icon={d.type === 'QID' ? 'id' : d.type === 'PASSPORT' ? 'globe' : 'doc'} bg={days <= 60 ? c.wait : undefined} fg={days <= 60 ? c.onWait : undefined} />}
                right={days < 0 ? <Chip tone="bad">{t('Ended')}</Chip> : undefined} onPress={d.url ? () => Linking.openURL(fileUrl(d.url)!) : undefined}
              />
            );
          })}
        </Rows>
      ) : <Empty icon="id" title={t('HR has not added your papers yet')} />}
      <Title>{t('Letters from HR')}</Title>
      {data.letters.length ? (
        <Rows>
          {data.letters.map((l, i) => (
            <Item
              key={l.id} last={i === data.letters.length - 1} lead={<Square icon="doc" />} title={t(LETTER[l.type] || l.type)} sub={fullDate(t, l.date)}
              onPress={l.content ? () => router.push(`/letter/${l.id}`) : l.url ? () => Linking.openURL(fileUrl(l.url)!) : undefined}
            />
          ))}
        </Rows>
      ) : <Empty icon="doc" title={t('No letters yet')}>{t('Ask for one and it shows here when HR has written it.')}</Empty>}
      <Btn kind="sec" icon="plus" onPress={() => router.push('/ask/letter')}>{t('Ask for a letter')}</Btn>
    </Screen>
  );
}
