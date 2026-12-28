import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { usePapers } from '../../lib/data';
import { letterPdf } from '../../lib/pdf';
import { useUi } from '../../lib/prefs';
import { LETTER, money } from '../../lib/words';
import { Btn, Card, Empty, errorText, Loading, Notice, Screen, Txt } from '../../ui/kit';
import { FONT } from '../../ui/theme';

export default function LetterPage() {
  const { t } = useUi();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error, refetch } = usePapers();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState('');
  const letter = data?.letters.find((l) => l.id === id);
  const content = letter?.content;
  if (!letter || !content) return <Screen title={t('Letter')} back>{data ? <Empty icon="doc" title={t('This letter is not here any more')} /> : <Loading error={error} retry={refetch} />}</Screen>;

  const save = async () => {
    setBusy(true);
    setFailed('');
    try {
      await letterPdf(content);
    } catch (e) {
      setFailed(errorText(e));
    }
    setBusy(false);
  };
  const sides = (content.language === 'BILINGUAL' ? ['en', 'ar'] : content.language === 'AR' ? ['ar'] : ['en']) as ('en' | 'ar')[];
  return (
    <Screen title={t(LETTER[letter.type] || letter.type)} back onRefresh={refetch} foot={<>{failed ? <Notice tone="bad">{t(failed)}</Notice> : null}<Btn icon="download" onPress={save} busy={busy}>{t('Save as PDF')}</Btn></>}>
      <Txt mut>{`${content.date}, ${content.reference}`}</Txt>
      {sides.map((side) => {
        const way = side === 'ar' ? { writingDirection: 'rtl', textAlign: 'right' } as const : undefined;
        return (
          <Card key={side}>
            <Txt style={way}>{content.addressee[side]}</Txt>
            <Txt size={18} weight={600} center>{content.title[side]}</Txt>
            {content.body[side].split('\n\n').map((part, i) => (
              <Txt key={i} style={way}>{part.split('**').map((bit, n) => (n % 2 ? <Text key={n} style={{ fontFamily: FONT[600] }}>{bit}</Text> : bit))}</Txt>
            ))}
            {content.salary?.map((row) => (
              <View key={row.en} style={{ flexDirection: side === 'ar' ? 'row-reverse' : 'row', justifyContent: 'space-between' }}><Txt mut>{row[side]}</Txt><Txt weight={500}>{`QAR ${money(row.amount)}`}</Txt></View>
            ))}
          </Card>
        );
      })}
    </Screen>
  );
}
