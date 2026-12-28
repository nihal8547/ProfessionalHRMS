import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useDays, useMe } from '../../lib/data';
import { timesheetPdf } from '../../lib/pdf';
import { isChanged, planText } from '../../lib/plan';
import { useUi } from '../../lib/prefs';
import { clock, dayNumber, hours, minutesOf, monthEnd, monthOf, plusDays, plusMonths, table, today, totals, WEEKDAYS, weekday, weeks, weekStart } from '../../lib/time';
import type { Day } from '../../lib/types';
import { dayMonth, monthName, range } from '../../lib/words';
import { Big, Btn, Card, Chip, DateBox, Empty, errorText, Facts, Item, k, Loading, Notice, Rows, Screen, Square, Title, Txt } from '../../ui/kit';
import { DayRow, Mover, TimeTabs } from '../../ui/time-parts';

const TABS: [string, string][] = [['days', 'Days'], ['sheet', 'Timesheet'], ['hours', 'Hours'], ['schedule', 'Schedule']];

export default function TimePage() {
  const { t } = useUi();
  const params = useLocalSearchParams<{ tab?: string }>();
  const tab = TABS.some(([id]) => id === params.tab) ? params.tab! : 'days';
  const [month, setMonth] = useState(monthOf(today()));
  const [week, setWeek] = useState(weekStart(today()));
  const now = today();

  // A week over two months belongs to the month that has already begun.
  const sheetMonth = monthOf(plusDays(week, 6) < now ? plusDays(week, 6) : now < week ? week : now);
  // One range for each page. The timesheet needs the whole month around its week.
  const span: Record<string, [string, string]> = {
    days: [`${month}-01`, monthEnd(month)],
    hours: [`${month}-01`, monthEnd(month)],
    sheet: [weekStart(`${sheetMonth}-01`), plusDays(week, 6)],
    schedule: [weekStart(now), plusDays(weekStart(now), 27)]
  };
  const { data, error, refetch } = useDays(...span[tab]);
  const mover = <Mover title={monthName(t, month)} onBack={() => setMonth(plusMonths(month, -1))} onNext={month < monthOf(now) ? () => setMonth(plusMonths(month, 1)) : undefined} />;

  return (
    <Screen title={t('My time')} onRefresh={refetch}>
      <TimeTabs tabs={TABS} value={tab} onChange={(id) => router.setParams({ tab: id })} />
      {tab === 'days' && <Days mover={mover} data={data} month={month} now={now} />}
      {tab === 'hours' && <Hours mover={mover} data={data} month={month} />}
      {tab === 'sheet' && <Sheet data={data} month={sheetMonth} week={week} setWeek={setWeek} now={now} />}
      {tab === 'schedule' && data && <Schedule data={data} now={now} />}
      {!data && <Loading error={error} retry={refetch} />}
    </Screen>
  );
}

const dayLook = (d: Day | undefined, c: ReturnType<typeof useUi>['c'], now: string) => {
  if (!d) return { bg: 'transparent', fg: c.mut, word: '' };
  if (d.date === now) return { bg: c.pri, fg: c.onPri, word: 'today' };
  if (d.in) return d.late ? { bg: c.wait, fg: c.onWait, word: 'late' } : { bg: c.soft, fg: c.onSoft, word: 'on time' };
  if (d.holiday) return { bg: c.bad, fg: c.onBad, word: 'holiday' };
  if (d.leave) return { bg: c.leave, fg: c.onLeave, word: 'leave' };
  return { bg: 'transparent', fg: d.off || !d.shift || d.date < now ? c.mut : c.ink, word: d.off ? 'Day off' : '' };
};

function Days({ data, mover, month, now }: { data?: Day[]; mover: React.ReactNode; month: string; now: string }) {
  const { c, t } = useUi();
  const sum = data && totals(data);
  const came = (data || []).filter((d) => d.in).reverse();
  const first = weekday(`${month}-01`);
  const cells: (Day | null)[] = data ? [...Array(first).fill(null), ...data] : [];
  while (cells.length % 7) cells.push(null);
  return (
    <>
      <Card pad={14}>
        {mover}
        {data && (
          <View style={{ gap: 5 }}>
            <View style={{ flexDirection: 'row', gap: 5 }}>{WEEKDAYS.map((d) => <Txt key={d} size={12} mut center style={{ flex: 1 }} lines={1}>{t(d)}</Txt>)}</View>
            {Array.from({ length: cells.length / 7 }, (_, r) => (
              <View key={r} style={{ flexDirection: 'row', gap: 5 }}>
                {cells.slice(r * 7, r * 7 + 7).map((d, i) => {
                  const look = dayLook(d || undefined, c, now);
                  const box = { flex: 1, height: 44, borderRadius: 13, backgroundColor: look.bg, alignItems: 'center', justifyContent: 'center' } as const;
                  if (!d) return <View key={i} style={box} />;
                  return (
                    <Pressable key={i} role="button" aria-label={`${dayMonth(t, d.date)}${look.word ? `, ${t(look.word)}` : ''}`} onPress={() => router.push(`/day/${d.date}`)} style={({ pressed }) => [box, pressed && k.pressed]}>
                      <Txt weight={500} color={look.fg}>{dayNumber(d.date)}</Txt>
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>
        )}
        {sum && (
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Key value={sum.onTime} label={t('On time')} bg={c.soft} fg={c.onSoft} /><Key value={sum.late} label={t('Late')} bg={c.wait} fg={c.onWait} />
            <Key value={sum.leave} label={t('Leave')} bg={c.leave} fg={c.onLeave} /><Key value={sum.holiday} label={t('Holiday')} bg={c.bad} fg={c.onBad} />
          </View>
        )}
      </Card>
      {data && (came.length ? (
        <>
          <Title>{t('Days you worked')}</Title>
          <Rows>{came.map((d, i) => <DayRow key={d.date} day={d} last={i === came.length - 1} />)}</Rows>
        </>
      ) : <Empty icon="cal" title={t('No work days in this month')}>{t('Your days show here after you scan the QR code.')}</Empty>)}
    </>
  );
}
const Key = ({ value, label, bg, fg }: { value: number; label: string; bg: string; fg: string }) => (
  <View style={{ flex: 1, backgroundColor: bg, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 4, alignItems: 'center' }}>
    <Txt size={22} weight={600} color={fg}>{value}</Txt><Txt size={12} color={fg} center>{label}</Txt>
  </View>
);

/** The day column is a little wider, for the longer Malayalam day names. */
const FIRST = 1.4;
function Sheet({ data, month, week, setWeek, now }: { data?: Day[]; month: string; week: string; setWeek: (w: string) => void; now: string }) {
  const { c, t } = useUi();
  const me = useMe().data;
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState('');
  const end = plusDays(week, 6);
  const days = (data || []).filter((d) => d.date >= week && d.date <= end);
  const sum = totals(days);
  const earlier = weeks((data || []).filter((d) => d.date < week)).reverse();
  const save = async () => {
    setBusy(true);
    setFailed('');
    try {
      await timesheetPdf((data || []).filter((d) => d.date.startsWith(month) && d.date <= now), monthName((w) => w, month), me!.person);
    } catch (e) {
      setFailed(errorText(e));
    }
    setBusy(false);
  };
  const cell = (text: string, right?: boolean, weight: 400 | 500 | 600 = 400, wide = 1) => <Txt weight={weight} style={{ flex: wide, textAlign: right ? 'right' : 'left', fontVariant: ['tabular-nums'] }} lines={1}>{text}</Txt>;
  return (
    <>
      <Card pad={14} gap={6}>
        <Mover title={range(t, week, end)} sub={week === weekStart(now) ? t('This week') : undefined} onBack={() => setWeek(plusDays(week, -7))} onNext={week < weekStart(now) ? () => setWeek(plusDays(week, 7)) : undefined} />
        {data && (
          <View>
            <View style={{ flexDirection: 'row', gap: 6, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: c.line }}>
              {['Day', 'In', 'Out', 'Total', 'Extra'].map((h, i) => <Txt key={h} size={13} weight={500} mut style={{ flex: i ? 1 : FIRST, textAlign: i > 2 ? 'right' : 'left' }} lines={1}>{t(h)}</Txt>)}
            </View>
            {days.map((d) => (
              <Pressable key={d.date} role="button" onPress={() => router.push(`/day/${d.date}`)} style={({ pressed }) => [{ flexDirection: 'row', gap: 6, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: c.line }, pressed && k.pressed]}>
                {cell(`${t(WEEKDAYS[weekday(d.date)])} ${dayNumber(d.date)}`, false, 500, FIRST)}
                {d.in ? <>{cell(clock(d.in))}{cell(d.out ? clock(d.out) : d.open ? t('Now') : '-')}{cell(table(d.worked), true)}{cell(table(d.extra), true)}</>
                  : <Txt mut style={{ flex: 4 }}>{t(d.leave ? 'Leave' : d.holiday ? 'Holiday' : d.off ? 'Day off' : d.date > now ? 'Next' : 'No scan')}</Txt>}
              </Pressable>
            ))}
            <View style={{ flexDirection: 'row', gap: 6, paddingTop: 12 }}>{cell(t('Week'), false, 600, FIRST)}{cell('')}{cell('')}{cell(table(sum.worked), true, 600)}{cell(table(sum.extra), true, 600)}</View>
          </View>
        )}
      </Card>
      {earlier.length > 0 && (
        <>
          <Title>{t('Earlier weeks')}</Title>
          <Rows>
            {earlier.map((w, i) => {
              const s = totals(w);
              return (
                <Item
                  key={w[0].date} last={i === earlier.length - 1} lead={<Square icon="cal" />} title={range(t, w[0].date, w[w.length - 1].date)}
                  sub={t('{n} days, {time} extra', { n: s.days, time: hours(s.extra) })} right={<Txt size={16} weight={600}>{hours(s.worked)}</Txt>} onPress={() => setWeek(w[0].date)}
                />
              );
            })}
          </Rows>
        </>
      )}
      {failed ? <Notice tone="bad">{t(failed)}</Notice> : null}
      {data && me && <Btn kind="sec" icon="download" onPress={save} busy={busy}>{t('Save {month} as PDF', { month: monthName(t, month) })}</Btn>}
    </>
  );
}

function Hours({ data, mover, month }: { data?: Day[]; mover: React.ReactNode; month: string }) {
  const { c, t } = useUi();
  if (!data) return <Card pad={14}>{mover}</Card>;
  const sum = totals(data);
  const list = weeks(data).map((w) => ({ from: w[0].date, to: w[w.length - 1].date, ...totals(w) }));
  const top = Math.max(1, ...list.map((w) => w.worked));
  const part = sum.planned ? Math.min(1, sum.worked / sum.planned) : 0;
  const lateBy = data.filter((d) => d.late && d.in).reduce((all, d) => all + Math.max(0, minutesOf(clock(d.in!)) - minutesOf(d.shift?.start || '08:00')), 0);
  return (
    <>
      <Card pad={14}>{mover}</Card>
      <Card color={c.deep}>
        <Txt color={c.pale}>{t('Worked in {month}', { month: monthName(t, month) })}</Txt>
        <Big size={48} color={c.white}>{hours(sum.worked)}</Big>
        {sum.planned > 0 && (
          <>
            <View role="img" aria-label={`${Math.round(part * 100)}%`} style={{ height: 12, borderRadius: 6, backgroundColor: c.deep2, overflow: 'hidden' }}><View style={{ width: `${part * 100}%`, height: 12, borderRadius: 6, backgroundColor: c.gold }} /></View>
            <Txt color={c.pale}>{t('of {n} hours planned for the month', { n: Math.round(sum.planned / 60) })}</Txt>
          </>
        )}
      </Card>
      <Card>
        <Title>{t('Week by week')}</Title>
        {list.map((w) => (
          <View key={w.from} style={k.row}>
            <Txt size={14} style={{ width: 62 }}>{t('{a} to {b}', { a: dayNumber(w.from), b: dayNumber(w.to) })}</Txt>
            <View style={{ flex: 1, height: 24, flexDirection: 'row', gap: 2 }}>
              <View style={{ width: `${(w.normal / top) * 100}%`, backgroundColor: c.bar, borderRadius: 6 }} />
              {w.extra > 0 && <View style={{ width: `${(w.extra / top) * 100}%`, backgroundColor: c.gold, borderRadius: 6 }} />}
            </View>
            <Txt size={14} weight={500} style={{ width: 66, textAlign: 'right' }}>{hours(w.worked)}</Txt>
          </View>
        ))}
        <View style={{ flexDirection: 'row', gap: 12, paddingTop: 6 }}>
          {([[c.bar, 'Normal', sum.normal], [c.gold, 'Overtime', sum.extra]] as const).map(([color, name, value]) => (
            <View key={name} style={{ flex: 1, flexDirection: 'row', gap: 10 }}>
              <View style={{ width: 14, height: 14, borderRadius: 5, backgroundColor: color, marginTop: 4 }} />
              <View><Txt size={14} mut>{t(name)}</Txt><Txt size={20} weight={600}>{hours(value)}</Txt></View>
            </View>
          ))}
        </View>
      </Card>
      <Facts
        rows={[
          [t('Days worked'), String(sum.days)],
          [t('Average each day'), hours(sum.average)],
          [t('Late, {n} days', { n: sum.late }), hours(lateBy)],
          [t('Longest day'), sum.longest ? `${dayMonth(t, sum.longest.date)}, ${hours(sum.longest.worked)}` : '-']
        ]}
      />
    </>
  );
}

function Schedule({ data, now }: { data: Day[]; now: string }) {
  const { c, t } = useUi();
  const changed = data.find((d) => d.date >= now && isChanged(d));
  const groups = weeks(data.filter((d) => d.date >= now)).filter((w, i) => i < 1 || w.some((d) => d.shift || d.off || d.leave));
  const names = ['This week', 'Next week'];
  return (
    <>
      {changed && <Notice tone="wait" icon="bell" title={t('{day} changed', { day: dayMonth(t, changed.date) })}>{planText(t, changed).join(', ')}</Notice>}
      {groups.map((week) => {
        const minutes = totals(week).planned;
        const at = (weekStart(week[0].date) === weekStart(now) ? 0 : weekStart(week[0].date) === plusDays(weekStart(now), 7) ? 1 : 2);
        return (
          <View key={week[0].date} style={{ gap: 8 }}>
            <Title right={minutes > 0 ? <Txt size={14} mut>{t('{n} hours', { n: Math.round(minutes / 60) })}</Txt> : undefined}>{at < 2 ? t(names[at]) : range(t, week[0].date, week[week.length - 1].date)}</Title>
            {week.map((d) => {
              const [title, sub] = planText(t, d);
              const rest = !d.shift || d.off || Boolean(d.leave);
              const isNow = d.date === now;
              return (
                <View key={d.date} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 12, borderRadius: 18, borderWidth: 1, borderStyle: rest && !isNow ? 'dashed' : 'solid', borderColor: isNow ? c.deep : rest ? c.fieldLine : c.card, backgroundColor: isNow ? c.deep : rest ? 'transparent' : c.card }}>
                  <DateBox top={t(WEEKDAYS[weekday(d.date)])} bottom={dayNumber(d.date)} bg={isNow ? c.deep2 : rest ? c.neutral : undefined} fg={isNow ? c.white : rest ? c.mut : undefined} />
                  <View style={{ flex: 1, minWidth: 0 }}><Txt size={17} weight={600} color={isNow ? c.white : undefined}>{title}</Txt><Txt size={14} color={isNow ? c.pale : c.mut}>{sub}</Txt></View>
                  {isNow ? <Txt size={14} weight={500} color={c.gold}>{t('Today')}</Txt> : isChanged(d) ? <Chip tone="wait">{t('Changed')}</Chip> : null}
                </View>
              );
            })}
          </View>
        );
      })}
    </>
  );
}
