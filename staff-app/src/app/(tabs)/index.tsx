import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { planShiftAlerts, showNews } from '../../lib/alerts';
import { useHome } from '../../lib/data';
import { useUi } from '../../lib/prefs';
import { clock, hours, momentOf, MONTHS, plusDays, shiftEnd, table, totals, WEEKDAYS, weekday, weekStart, dayNumber } from '../../lib/time';
import type { Home } from '../../lib/types';
import { isChanged, planText } from '../../lib/plan';
import { LEAVE, number, shortDay } from '../../lib/words';
import { Avatar, Big, Btn, Card, Chip, DateBox, Icon, Item, k, Loading, Sadu, Screen, Square, TextLink, Title, Txt } from '../../ui/kit';
import type { IconName } from '../../ui/icons';

export default function HomePage() {
  const { data, error, refetch } = useHome();
  const { prefs } = useUi();
  const unread = data?.unread;
  useEffect(() => {
    if (data) planShiftAlerts(data, prefs).catch(() => {});
  }, [data, prefs]);
  useEffect(() => {
    if (unread !== undefined) showNews().catch(() => {});
  }, [unread]);

  if (!data) return <Screen title=" " dark={!error}><Loading error={error} retry={refetch} light /></Screen>;
  return (
    <Screen head={<Hero home={data} />} onRefresh={refetch}>
      <Quick />
      <Week home={data} />
      <Numbers home={data} />
      <NextShifts home={data} />
    </Screen>
  );
}

/** Re-draws every half minute, so the running time moves without asking the server. */
const useNow = () => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);
  return now;
};

function Hero({ home }: { home: Home }) {
  const { c, t } = useUi();
  const top = useSafeAreaInsets().top;
  const now = useNow();
  const { person, company, status, unread } = home;
  const hour = Number(clock(new Date(now).toISOString()).slice(0, 2));
  const hello = t(hour < 12 ? 'Good morning, {name}' : hour < 17 ? 'Good afternoon, {name}' : 'Good evening, {name}', { name: person.firstName });
  return (
    <View style={{ backgroundColor: c.deep }}>
      <View style={{ paddingTop: top + 12, paddingHorizontal: 20, paddingBottom: 22, width: '100%', maxWidth: 640, alignSelf: 'center' }}>
        <View style={[k.row, { marginBottom: 20 }]}>
          <Pressable role="button" aria-label={t('Profile')} onPress={() => router.push('/profile')}><Avatar name={`${person.firstName} ${person.lastName}`} photo={person.photo} /></Pressable>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Txt heading size={18} weight={600} color={c.white} lines={1}>{hello}</Txt>
            <Txt size={13} color={c.pale} lines={1}>{company.nameEn}, {shortDay(t, home.today)}</Txt>
          </View>
          <Pressable
            role="button" aria-label={unread ? t('News for you, {n} new', { n: unread }) : t('News for you')} onPress={() => router.push('/news')}
            style={({ pressed }) => [{ width: 44, height: 44, borderRadius: 14, backgroundColor: c.deep2, alignItems: 'center', justifyContent: 'center' }, pressed && k.pressed]}
          >
            <Icon name="bell" size={24} color={c.white} />
            {unread > 0 && <View style={{ position: 'absolute', top: 9, right: 9, width: 11, height: 11, borderRadius: 6, backgroundColor: c.gold, borderWidth: 2, borderColor: c.deep }} />}
          </Pressable>
        </View>
        <Today home={home} now={now} />
        {status && (
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
            <Fact label={t('Came in')} value={clock(status.in)} />
            {status.out ? <Fact label={t('Went out')} value={clock(status.out)} /> : <Fact label={t('Place')} value={status.place || t('Not saved')} />}
          </View>
        )}
        {!status?.open && (
          <Btn kind="gold" icon="scan" onPress={() => router.push('/scan')} style={{ marginTop: 18 }}>{t(status?.out ? 'Scan QR again' : 'Scan QR to come in')}</Btn>
        )}
      </View>
      <Sadu />
    </View>
  );
}

const Fact = ({ label, value }: { label: string; value: string }) => {
  const { c } = useUi();
  return (
    <View style={{ flex: 1, minWidth: 0, backgroundColor: c.deep2, borderRadius: 16, paddingVertical: 12, paddingHorizontal: 14 }}>
      <Txt size={13} color={c.pale}>{label}</Txt>
      <Txt size={17} weight={600} color={c.white} lines={1}>{value}</Txt>
    </View>
  );
};

function Today({ home, now }: { home: Home; now: number }) {
  const { t } = useUi();
  const { status, days } = home;
  if (status && !status.forgot) {
    const plan = days.find((d) => d.date === status.date)?.shift;
    const goal = plan?.minutes || 480;
    const worked = status.open ? Math.max(0, Math.floor((now - new Date(status.in).getTime()) / 60000)) : status.worked;
    const left = goal - worked;
    return (
      <Arc
        part={worked / goal} from={plan?.start} to={plan ? shiftEnd(plan) : undefined} big={hours(worked)}
        over={t(status.open ? 'On duty' : 'Worked today')}
        under={!status.open ? t('You are out') : left > 0 ? t('{time} to go', { time: hours(left) }) : t('{time} extra', { time: hours(-left) })}
      />
    );
  }
  const day = days.find((d) => d.date === home.today);
  if (day?.leave) return <Arc part={0} over={t('Today')} big={t('On leave')} under={t(LEAVE[day.leave] || day.leave)} />;
  if (day?.off) return <Arc part={0} over={t('Today')} big={t('Day off')} under={t('Enjoy your rest')} />;
  if (day?.shift) {
    const wait = Math.ceil((momentOf(day.date, day.shift.start).getTime() - now) / 60000);
    const under = wait > 90 ? t('in {time}', { time: hours(wait) }) : wait > 0 ? t('in {n} minutes', { n: wait }) : t('started {time} ago', { time: hours(-wait) });
    return <Arc part={0} from={day.shift.start} to={shiftEnd(day.shift)} over={t(wait > 0 ? 'Your shift starts at' : 'Your shift was at')} big={day.shift.start} under={under} />;
  }
  return <Arc part={0} over={t('Today')} big={t('No shift')} under={t('HR has not planned this day')} />;
}

const Arc = ({ part, over, big, under, from, to }: { part: number; over: string; big: string; under: string; from?: string; to?: string }) => {
  const { c } = useUi();
  const length = Math.PI * 132;
  const done = Math.min(1, Math.max(0, part)) * length;
  return (
    <View style={{ alignSelf: 'center', width: 300 }}>
      <View style={{ height: 164 }}>
        <Svg width={300} height={164} style={{ position: 'absolute' }} aria-hidden>
          <Path d="M18 150a132 132 0 0 1 264 0" stroke={c.deep2} strokeWidth={16} strokeLinecap="round" fill="none" />
          {done > 1 && <Path d="M18 150a132 132 0 0 1 264 0" stroke={c.gold} strokeWidth={16} strokeLinecap="round" fill="none" strokeDasharray={[done, length * 2]} />}
        </Svg>
        <View style={{ position: 'absolute', left: 30, right: 30, bottom: 4, alignItems: 'center' }}>
          <Txt size={14} color={c.pale}>{over}</Txt>
          <Big size={/\d/.test(big) ? 46 : 32} color={c.white}>{big}</Big>
          <Txt size={14} color={c.pale} center>{under}</Txt>
        </View>
      </View>
      <View style={[k.between, { marginTop: 6 }]}><Txt size={13} color={c.pale}>{from || ' '}</Txt><Txt size={13} color={c.pale}>{to || ' '}</Txt></View>
    </View>
  );
};

function Quick() {
  const { c, t } = useUi();
  const links: [string, IconName, string][] = [['Leave', 'plane', '/ask/leave'], ['Payslips', 'cash', '/payslips'], ['ID card', 'id', '/id-card'], ['Papers', 'doc', '/papers']];
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      {links.map(([name, icon, to]) => (
        <Pressable key={to} role="link" onPress={() => router.push(to)} style={({ pressed }) => [{ flex: 1, alignItems: 'center', gap: 8 }, pressed && k.pressed]}>
          <Square icon={icon} size={60} bg={c.card} fg={c.pri} />
          <Txt size={13} weight={500} center>{t(name)}</Txt>
        </Pressable>
      ))}
    </View>
  );
}

function Week({ home }: { home: Home }) {
  const { c, t } = useUi();
  const start = weekStart(home.today);
  const week = home.days.filter((d) => d.date >= start && d.date <= plusDays(start, 6));
  const sum = totals(week);
  // Rest days without work are left out, so the bars stay wide.
  const shown = week.filter((d) => d.worked > 0 || (!d.off && weekday(d.date) < 5) || d.date === home.today);
  const top = Math.max(600, ...shown.map((d) => d.worked));
  return (
    <Card>
      <Title right={<TextLink onPress={() => router.navigate('/time?tab=sheet')}>{t('Timesheet')}</TextLink>}>{t('This week')}</Title>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
        <Big>{hours(sum.worked)}</Big>
        {sum.planned > 0 && <Txt mut>{t('of {time}', { time: `${Math.round(sum.planned / 60)}h` })}</Txt>}
      </View>
      <View role="img" aria-label={t('Hours worked each day this week')} style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}>
        {shown.map((d) => {
          const now = d.date === home.today;
          return (
            <View key={d.date} style={{ flex: 1, alignItems: 'center', gap: 6 }}>
              <Txt size={12} weight={500}>{d.worked ? table(d.worked).replace(/^0/, '') : ' '}</Txt>
              <View style={{ width: '100%', height: 74, borderRadius: 10, backgroundColor: c.neutral, justifyContent: 'flex-end', overflow: 'hidden' }}>
                <View style={{ height: `${(d.worked / top) * 100}%`, backgroundColor: now ? c.gold : c.bar, borderRadius: 10 }} />
              </View>
              <Txt size={13} weight={now ? 600 : 400} mut={!now}>{t(WEEKDAYS[weekday(d.date)])}</Txt>
            </View>
          );
        })}
      </View>
    </Card>
  );
}

function Numbers({ home }: { home: Home }) {
  const { t } = useUi();
  const month = home.today.slice(0, 7);
  const sum = totals(home.days.filter((d) => d.date.startsWith(month)));
  const name = t(MONTHS[Number(month.slice(5)) - 1]);
  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Stat icon="clock" value={hours(sum.worked)} label={t('Worked in {month}', { month: name })} to="/time?tab=hours" />
        <Stat icon="chart" value={hours(sum.extra)} label={t('Overtime in {month}', { month: name })} to="/time?tab=hours" />
      </View>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Stat icon="check" value={t('{n} days', { n: sum.onTime })} label={t('On time, {n} late', { n: sum.late })} to="/time?tab=days" />
        <Stat icon="plane" value={t('{n} days', { n: number(home.leave.left) })} label={t('Leave left')} to="/leave" />
      </View>
    </View>
  );
}
const Stat = ({ icon, value, label, to }: { icon: IconName; value: string; label: string; to: string }) => {
  const { c } = useUi();
  return (
    <Pressable role="link" style={({ pressed }) => [{ flex: 1 }, pressed && k.pressed]} onPress={() => router.navigate(to)}>
      <Card pad={16} gap={12} style={{ flexGrow: 1 }}>
        <Icon name={icon} color={c.pri} />
        <View style={{ gap: 3 }}><Big size={26}>{value}</Big><Txt size={14} mut>{label}</Txt></View>
      </Card>
    </Pressable>
  );
};

function NextShifts({ home }: { home: Home }) {
  const { c, t } = useUi();
  const next = home.days.filter((d) => d.date > home.today && (d.shift || d.off || d.leave)).slice(0, 4);
  return (
    <Card gap={4}>
      <Title right={<TextLink onPress={() => router.navigate('/time?tab=schedule')}>{t('Schedule')}</TextLink>}>{t('Next shifts')}</Title>
      {next.length === 0 && <Txt mut style={{ paddingVertical: 10 }}>{t('HR has not planned your next days yet.')}</Txt>}
      {next.map((d, i) => {
        const [title, sub] = planText(t, d);
        const rest = !d.shift || d.off || Boolean(d.leave);
        return (
          <Item
            key={d.date} last={i === next.length - 1} title={title} sub={sub}
            lead={<DateBox top={t(WEEKDAYS[weekday(d.date)])} bottom={dayNumber(d.date)} bg={rest ? c.neutral : undefined} fg={rest ? c.mut : undefined} />}
            right={isChanged(d) ? <Chip tone="wait">{t('Changed')}</Chip> : undefined}
          />
        );
      })}
    </Card>
  );
}
