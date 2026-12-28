import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { PAGE } from '../lib/alerts';
import { post } from '../lib/api';
import { queries, useNews } from '../lib/data';
import { useUi } from '../lib/prefs';
import { clock, dayOf, today } from '../lib/time';
import type { News } from '../lib/types';
import { dayMonth } from '../lib/words';
import { Empty, Item, Loading, Rows, Screen, Square, Title, Txt } from '../ui/kit';
import type { IconName } from '../ui/icons';

const ICON: Record<News['kind'], IconName> = { SCHEDULE: 'cal', REQUEST: 'check', PAYSLIP: 'cash', LETTER: 'doc', PAPER: 'id', REVIEW: 'star' };

export default function NewsPage() {
  const { t } = useUi();
  const { data, error, refetch } = useNews();
  // What was new when the page opened stays under "New" until the page is closed.
  const [fresh, setFresh] = useState<string[]>([]);
  const marking = useRef(false);
  useEffect(() => {
    const unread = data?.filter((n) => !n.readAt).map((n) => n.id) || [];
    if (!unread.length || marking.current) return;
    marking.current = true;
    setFresh((now) => [...new Set([...now, ...unread])]);
    post('/app/news/read').then(() => queries.invalidateQueries()).catch(() => {}).finally(() => {
      marking.current = false;
    });
  }, [data]);
  if (!data) return <Screen title={t('News for you')} back><Loading error={error} retry={refetch} /></Screen>;
  const isNew = (n: News) => !n.readAt || fresh.includes(n.id);
  const groups: [string, News[]][] = [['New', data.filter(isNew)], ['Earlier', data.filter((n) => !isNew(n))]];
  return (
    <Screen title={t('News for you')} back onRefresh={refetch}>
      {data.length === 0 && <Empty icon="bell" title={t('No news yet')}>{t('Shift changes, answers from HR and payslips show here.')}</Empty>}
      {groups.filter(([, list]) => list.length).map(([name, list]) => [
        <Title key={name}>{t(name)}</Title>,
        <Rows key={`${name} list`}>{list.map((n, i) => <Row key={n.id} news={n} last={i === list.length - 1} />)}</Rows>
      ])}
    </Screen>
  );
}

const Row = ({ news: n, last }: { news: News; last: boolean }) => {
  const { c, t } = useUi();
  const warn = n.kind === 'SCHEDULE' || n.kind === 'PAPER';
  const day = dayOf(n.createdAt);
  const page = n.refId && n.kind === 'REQUEST' ? `/request/${n.refId}` : n.refId && n.kind === 'REVIEW' ? `/reviews/${n.refId}` : PAGE[n.kind];
  return (
    <Item
      last={last} arrow={false} lead={<Square icon={n.title.endsWith('declined') ? 'x' : ICON[n.kind]} bg={warn ? c.wait : undefined} fg={warn ? c.onWait : undefined} />} title={t(n.title)} sub={n.body}
      right={<Txt size={13} mut>{day === today() ? clock(n.createdAt) : dayMonth(t, day)}</Txt>} onPress={() => router.navigate(page)}
    />
  );
};
