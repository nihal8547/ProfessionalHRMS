import { router } from 'expo-router';
import { useReviews } from '../../lib/data';
import { useUi } from '../../lib/prefs';
import type { Review } from '../../lib/types';
import { fullDate } from '../../lib/words';
import { Btn, Empty, Item, Loading, Notice, Rows, Screen, Square, Title, Txt } from '../../ui/kit';
import { ReviewBody } from '../../ui/review';

export default function Reviews() {
  const { t } = useUi();
  const { data, error, refetch } = useReviews();
  if (!data) return <Screen title={t('My reviews')} back><Loading error={error} retry={refetch} /></Screen>;
  const write = data.filter((r) => r.canWrite);
  const last = data.find((r) => r.status === 'COMPLETED');
  const others = data.filter((r) => !write.includes(r) && r !== last);
  const line = (r: Review) => (r.status === 'COMPLETED' ? (r.reviewer ? t('Reviewed by {name}', { name: r.reviewer }) : t('Finished')) : t('With your manager'));
  return (
    <Screen title={t('My reviews')} back onRefresh={refetch}>
      {data.length === 0 && <Empty icon="star" title={t('No reviews yet')}>{t('When HR starts a review, you write your part here.')}</Empty>}
      {write.map((r) => (
        <Notice key={r.id} tone="wait" icon="edit" title={t('Write your part: {period}', { period: r.period })}>{r.dueDate ? t('Send it before {date}.', { date: fullDate(t, r.dueDate) }) : t('Your manager reads it before writing their part.')}</Notice>
      ))}
      {write.map((r) => <Btn key={r.id} onPress={() => router.push(`/reviews/${r.id}`)}>{write.length > 1 ? t('Write {period}', { period: r.period }) : t('Write my part')}</Btn>)}
      {last && <ReviewBody review={last} />}
      {others.length > 0 && (
        <>
          <Title>{t('Earlier')}</Title>
          <Rows>{others.map((r, i) => <Item key={r.id} last={i === others.length - 1} lead={<Square icon="star" />} title={r.period} sub={line(r)} right={r.rating ? <Txt size={16} weight={600}>{r.rating.toFixed(1)}</Txt> : undefined} onPress={() => router.push(`/reviews/${r.id}`)} />)}</Rows>
        </>
      )}
    </Screen>
  );
}
