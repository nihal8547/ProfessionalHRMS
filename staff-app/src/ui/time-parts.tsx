import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useUi } from '../lib/prefs';
import { clock, dayNumber, hours, WEEKDAYS, weekday } from '../lib/time';
import type { Day } from '../lib/types';
import { Chip, DateBox, IconBtn, Item, Txt } from './kit';

export const Mover = ({ title, sub, onBack, onNext }: { title: string; sub?: string; onBack: () => void; onNext?: () => void }) => {
  const { c, t } = useUi();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <IconBtn icon="left" label={t('Before')} onPress={onBack} color={c.pri} />
      <View style={{ alignItems: 'center', flexShrink: 1 }}><Txt size={18} weight={600} center>{title}</Txt>{sub ? <Txt size={13} mut>{sub}</Txt> : null}</View>
      <IconBtn icon="right" label={t('Next')} onPress={onNext || (() => {})} disabled={!onNext} color={c.pri} />
    </View>
  );
};

export const DayRow = ({ day, last }: { day: Day; last?: boolean }) => {
  const { c, t } = useUi();
  const end = day.out ? clock(day.out) : t(day.open ? 'Now' : 'no time out');
  return (
    <Item
      last={last} arrow={false} title={`${clock(day.in!)} ${t('to')} ${end}`} sub={day.inPlace || t('No place saved')} onPress={() => router.push(`/day/${day.date}`)}
      lead={<DateBox top={t(WEEKDAYS[weekday(day.date)])} bottom={dayNumber(day.date)} bg={day.late ? c.wait : undefined} fg={day.late ? c.onWait : undefined} />}
      right={(
        <View style={{ alignItems: 'flex-end', gap: 2 }}>
          <Txt size={16} weight={600}>{hours(day.worked)}</Txt>
          {day.open ? <Chip>{t('On duty')}</Chip> : day.forgot ? <Chip tone="bad">{t('No time out')}</Chip> : day.late ? <Chip tone="wait">{t('Late')}</Chip> : null}
        </View>
      )}
    />
  );
};

export const TimeTabs = ({ tabs, value, onChange }: { tabs: [string, string][]; value: string; onChange: (tab: string) => void }) => {
  const { c, t } = useUi();
  return (
    <View role="tablist" style={{ flexDirection: 'row', backgroundColor: c.neutral, borderRadius: 16, padding: 4 }}>
      {tabs.map(([id, name]) => {
        const on = id === value;
        return (
          <Pressable key={id} role="tab" aria-selected={on} onPress={() => onChange(id)} style={{ flexGrow: 1, minHeight: 44, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: on ? c.card : 'transparent' }}>
            <Txt size={14} weight={500} color={on ? c.ink : c.mut} lines={1}>{t(name)}</Txt>
          </Pressable>
        );
      })}
    </View>
  );
};
