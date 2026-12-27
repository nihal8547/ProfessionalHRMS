import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { put } from '../../lib/api';
import { useReviews, useSend } from '../../lib/data';
import { useUi } from '../../lib/prefs';
import type { Review } from '../../lib/types';
import { Btn, Empty, errorText, Field, Loading, Notice, Pick, Screen, Txt } from '../../ui/kit';
import { ReviewBody } from '../../ui/review';

export default function ReviewPage() {
  const { t } = useUi();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error, refetch } = useReviews();
  const [sent, setSent] = useState(false);
  const r = data?.find((x) => x.id === id);
  if (!r) return <Screen title={t('Review')} back>{data ? <Empty icon="star" title={t('This review is not here any more')} /> : <Loading error={error} retry={refetch} />}</Screen>;
  if (r.canWrite && !sent) return <Write review={r} done={() => setSent(true)} />;
  return (
    <Screen title={r.period} back onRefresh={refetch}>
      {sent && <Notice tone="ok" icon="check" title={t('Sent to your manager')}>{t('You get news when your manager finishes.')}</Notice>}
      <ReviewBody review={r} />
    </Screen>
  );
}

function Write({ review, done }: { review: Review; done: () => void }) {
  const { t } = useUi();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [wrong, setWrong] = useState('');
  const send = useSend(() => put(`/performance/appraisals/${review.id}/self-evaluation`, { selfEvaluation: answers }), done);
  const set = (id: string) => (value: string) => setAnswers((all) => ({ ...all, [id]: value }));
  const press = () => {
    const missing = review.questions.some((q) => !answers[q.id]?.trim());
    setWrong(missing ? 'Answer every question first' : '');
    if (!missing) send.mutate(undefined);
  };
  const problem = wrong || (send.error && errorText(send.error));
  return (
    <Screen title={review.period} back gap={24} foot={<>{problem ? <Notice tone="bad">{t(problem)}</Notice> : null}<Btn onPress={press} busy={send.isPending} disabled={!review.questions.length}>{t('Send to my manager')}</Btn></>}>
      <Txt mut>{t('Write about your own work. Your manager reads it before writing their part.')}</Txt>
      {review.questions.length === 0 && <Empty icon="star" title={t('This review has no questions')}>{t('Ask HR to add them.')}</Empty>}
      {review.questions.map((q) => (q.type === 'text'
        ? <Field key={q.id} label={q.text} value={answers[q.id] || ''} onChangeText={set(q.id)} multiline maxLength={2000} />
        : (
          <Pick
            key={q.id} label={q.text} value={answers[q.id] || ''} onChange={set(q.id)}
            options={q.type === 'rating' ? ['1', '2', '3', '4', '5'].map((n) => ({ value: n, label: n })) : ['Yes', 'No'].map((w) => ({ value: w, label: t(w) }))}
          />
        )))}
    </Screen>
  );
}
