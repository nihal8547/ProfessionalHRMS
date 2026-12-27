import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { useDays } from '../../lib/data';
import { planText } from '../../lib/plan';
import { useUi } from '../../lib/prefs';
import { clock, dayOf, hours, today } from '../../lib/time';
import { dayMonth, longDay } from '../../lib/words';
import { Big, Btn, Card, Chip, Empty, Facts, Loading, Notice, Screen, Square, Txt } from '../../ui/kit';

export default function DayPage() {
  const { c, t } = useUi();
  const { date } = useLocalSearchParams<{ date: string }>();
  const { data, error, refetch } = useDays(date, date);
  const day = data?.[0];
  const past = date <= today();
  const place = (name: string | null) => (name ? t('QR scan at {place}', { place: name }) : t('Not by QR scan'));

  return (
    <Screen
      title={longDay(t, date)} back onRefresh={refetch}
      foot={day && past ? <Btn kind="sec" onPress={() => router.push(`/ask/timefix?date=${date}`)}>{t('Something is wrong? Ask HR to fix it')}</Btn> : undefined}
    >
      {!day ? <Loading error={error} retry={refetch} /> : (
        <>
          {day.in ? (
            <>
              <Card color={c.deep}>
                <Txt color={c.pale}>{t(day.open ? 'On duty' : 'You worked')}</Txt>
                <Big size={44} color={c.white}>{hours(day.worked)}</Big>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  {([['Normal', day.worked - day.extra], ['Overtime', day.extra]] as const).map(([name, value]) => (
                    <View key={name} style={{ flex: 1, backgroundColor: c.deep2, borderRadius: 16, paddingVertical: 12, paddingHorizontal: 14 }}><Txt size={13} color={c.pale}>{t(name)}</Txt><Txt size={17} weight={600} color={c.white}>{hours(value)}</Txt></View>
                  ))}
                </View>
              </Card>
              {day.forgot && <Notice tone="bad" title={t('No time out')}>{t('You did not scan when you left, so no hours are counted. Ask HR to fix it.')}</Notice>}
              <Card gap={0}>
                <Event time={clock(day.in)} title={t('Came in')} sub={place(day.inPlace)} />
                {day.out && <Event last time={clock(day.out)} title={dayOf(day.out) !== date ? t('Went out, {day}', { day: dayMonth(t, dayOf(day.out)) }) : t('Went out')} sub={place(day.outPlace)} />}
              </Card>
            </>
          ) : (
            <Empty icon="cal" title={t(day.leave ? 'You were on leave' : day.holiday ? 'Holiday' : day.off ? 'Day off' : past ? 'No scan on this day' : 'This day has not come yet')} />
          )}
          <Facts
            rows={[
              [t('Shift'), planText(t, day)[0]],
              ...(day.shift && !day.off ? [[t('Shift name'), day.shift.name] as [string, string]] : []),
              ...(day.in ? [[t('Status'), <Chip key="s" tone={day.late ? 'wait' : 'ok'}>{t(day.late ? 'Late' : 'On time')}</Chip>] as [string, React.ReactNode]] : [])
            ]}
          />
        </>
      )}
    </Screen>
  );
}

const Event = ({ time, title, sub, last }: { time: string; title: string; sub: string; last?: boolean }) => {
  const { c } = useUi();
  return (
    <View style={{ flexDirection: 'row', gap: 14 }}>
      <View style={{ alignItems: 'center' }}>
        <Square icon="scan" />
        {!last && <View style={{ flex: 1, width: 2, minHeight: 18, backgroundColor: c.line }} />}
      </View>
      <View style={{ paddingBottom: last ? 0 : 18, flex: 1 }}><Txt size={22} weight={600}>{time}</Txt><Txt weight={500}>{title}</Txt><Txt size={14} mut>{sub}</Txt></View>
    </View>
  );
};
