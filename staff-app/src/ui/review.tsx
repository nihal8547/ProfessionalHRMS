import { View } from 'react-native';
import { useUi } from '../lib/prefs';
import type { Question, Review } from '../lib/types';
import { Big, Card, Txt } from './kit';

/** A sent or finished review: the total, the manager's words, and both answers to each question. */
export const ReviewBody = ({ review: r }: { review: Review }) => {
  const { c, t } = useUi();
  return (
    <>
      <Card>
        <Txt mut>{r.period}</Txt>
        {r.rating ? <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}><Big size={46}>{r.rating.toFixed(1)}</Big><Txt mut>{t('of 5')}</Txt></View> : <Txt weight={500}>{t('Your manager has not finished yet.')}</Txt>}
        {r.comments ? <View style={{ backgroundColor: c.ground, borderRadius: 14, padding: 14 }}><Txt>{r.comments}</Txt></View> : null}
        {r.reviewer && r.rating ? <Txt size={14} mut>{t('Reviewed by {name}', { name: r.reviewer })}</Txt> : null}
      </Card>
      {r.questions.map((q) => (
        <Card key={q.id} gap={10}>
          <Txt weight={600}>{q.text}</Txt>
          <Answer who={t('You')} q={q} value={r.mine?.[q.id]} />
          {r.manager && <Answer who={t('Manager')} q={q} value={r.manager[q.id]} />}
        </Card>
      ))}
    </>
  );
};

const Answer = ({ who, q, value }: { who: string; q: Question; value?: string }) => {
  const { c, t } = useUi();
  const score = q.type === 'rating' && Number(value);
  if (!value) return <Txt size={14} mut>{`${who}: ${t('no answer')}`}</Txt>;
  if (score) {
    return (
      <View style={{ gap: 6 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Txt size={14} mut>{who}</Txt><Txt size={14} weight={600}>{t('{n} of 5', { n: score })}</Txt></View>
        <View aria-hidden style={{ height: 10, borderRadius: 5, backgroundColor: c.neutral, overflow: 'hidden' }}><View style={{ width: `${score * 20}%`, height: 10, borderRadius: 5, backgroundColor: c.pri }} /></View>
      </View>
    );
  }
  return <View><Txt size={14} mut>{who}</Txt><Txt>{q.type === 'yes_no' ? t(value) : value}</Txt></View>;
};
