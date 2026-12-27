import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { usePayslips } from '../../lib/data';
import { useUi } from '../../lib/prefs';
import { MONTHS } from '../../lib/time';
import { money } from '../../lib/words';
import { Big, Empty, Icon, Item, k, Loading, Rows, Screen, Square, Title, Txt } from '../../ui/kit';

export default function Payslips() {
  const { c, t } = useUi();
  const { data, error, refetch } = usePayslips();
  const [last, ...older] = data || [];
  return (
    <Screen title={t('Payslips')} back onRefresh={refetch}>
      {!data ? <Loading error={error} retry={refetch} /> : !last ? <Empty icon="cash" title={t('No payslip yet')}>{t('Your payslips show here after HR closes the month.')}</Empty> : (
        <>
          <Pressable role="link" onPress={() => router.push(`/payslips/${last.id}`)} style={({ pressed }) => [{ backgroundColor: c.deep, borderRadius: 22, padding: 22, gap: 10 }, pressed && k.pressed]}>
            <Txt color={c.pale}>{`${t(MONTHS[last.month - 1])} ${last.year}`}</Txt>
            <Big size={44} color={c.white}>{`${money(last.net)} QAR`}</Big>
            <View style={k.between}><Txt weight={500} color={c.white}>{t('See how it adds up')}</Txt><Icon name="right" color={c.white} /></View>
          </Pressable>
          {older.length > 0 && (
            <>
              <Title>{t('Earlier')}</Title>
              <Rows>
                {older.map((s, i) => (
                  <Item key={s.id} last={i === older.length - 1} lead={<Square icon="doc" />} title={`${t(MONTHS[s.month - 1])} ${s.year}`} sub={t(s.paid ? 'Paid' : 'Approved')} right={<Txt size={16} weight={600}>{`${money(s.net)} QAR`}</Txt>} onPress={() => router.push(`/payslips/${s.id}`)} />
                ))}
              </Rows>
            </>
          )}
          <Txt size={14} mut>{t('Your payslips show here after HR closes the month.')}</Txt>
        </>
      )}
    </Screen>
  );
}
