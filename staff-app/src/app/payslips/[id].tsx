import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useMe, usePayslips } from '../../lib/data';
import { payslipPdf } from '../../lib/pdf';
import { useUi } from '../../lib/prefs';
import { MONTHS } from '../../lib/time';
import { money } from '../../lib/words';
import { Big, Btn, Card, Empty, errorText, Facts, Loading, Notice, Screen, Txt } from '../../ui/kit';

export default function PayslipPage() {
  const { c, t } = useUi();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error, refetch } = usePayslips();
  const person = useMe().data?.person;
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState('');
  const slip = data?.find((s) => s.id === id);
  if (!slip) return <Screen title={t('Payslip')} back>{data ? <Empty icon="cash" title={t('This payslip is not here any more')} /> : <Loading error={error} retry={refetch} />}</Screen>;

  const parts = slip.plus.filter((p) => p.amount > 0);
  const colors = [c.pri, c.bar, c.gold, c.leave, c.neutral];
  const save = async () => {
    setBusy(true);
    setFailed('');
    try {
      await payslipPdf(slip, person!);
    } catch (e) {
      setFailed(errorText(e));
    }
    setBusy(false);
  };
  return (
    <Screen title={`${t(MONTHS[slip.month - 1])} ${slip.year}`} back onRefresh={refetch}>
      <Card>
        <Txt mut>{t(slip.paid ? 'Paid to your bank' : 'Goes to your bank')}</Txt>
        <Big size={42}>{`${money(slip.net)} QAR`}</Big>
        <View aria-hidden style={{ flexDirection: 'row', height: 16, borderRadius: 8, overflow: 'hidden', gap: 2 }}>
          {parts.map((p, i) => <View key={p.label} style={{ flex: p.amount, backgroundColor: colors[i % colors.length] }} />)}
        </View>
      </Card>
      <Facts
        rows={[
          ...parts.map((p) => [t(p.label), `${money(p.amount)} QAR`] as [string, string]),
          ...slip.minus.filter((p) => p.amount > 0).map((p) => [t(p.label), `- ${money(p.amount)} QAR`] as [string, string]),
          [t('To your bank'), `${money(slip.net)} QAR`]
        ]}
      />
      {failed ? <Notice tone="bad">{t(failed)}</Notice> : null}
      <Btn icon="download" onPress={save} busy={busy} disabled={!person}>{t('Save as PDF')}</Btn>
    </Screen>
  );
}
