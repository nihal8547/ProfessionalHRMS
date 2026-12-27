import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { createElement } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { useUi } from '../lib/prefs';
import { fullDate } from '../lib/words';
import { Icon, Labeled, Txt, useFieldStyle } from './kit';

type Props = { label: string; value: string; onChange: (value: string) => void; min?: string; max?: string; style?: object };
const two = (n: number) => String(n).padStart(2, '0');

/**
 * The phone's own picker, for a day ("2026-12-21") or a time ("07:00"). The picker works in the phone's time zone,
 * so the parts are read back in that zone too. That keeps the text exactly as it was picked.
 */
const Picker = ({ label, value, onChange, min, max, style, mode }: Props & { mode: 'date' | 'time' }) => {
  const { c, t, dark } = useUi();
  const box = useFieldStyle();
  const day = mode === 'date';
  const asDate = (text: string) => (day ? new Date(`${text}T12:00:00`) : new Date(2026, 0, 1, Number(text.slice(0, 2)), Number(text.slice(3))));
  const asText = (d: Date) => (day ? `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}` : `${two(d.getHours())}:${two(d.getMinutes())}`);
  const limits = { minimumDate: day && min ? asDate(min) : undefined, maximumDate: day && max ? asDate(max) : undefined };
  const now = asDate(value || (day ? asText(new Date()) : '08:00'));
  const picked = (_: unknown, date: Date) => onChange(asText(date));

  let control;
  if (Platform.OS === 'web') {
    control = createElement('input', {
      type: mode, value, min, max, 'aria-label': label, onChange: (e: { target: { value: string } }) => onChange(e.target.value),
      style: { ...box, height: 54, boxSizing: 'border-box', width: '100%', borderStyle: 'solid', paddingLeft: 16, paddingRight: 12, colorScheme: dark ? 'dark' : 'light' }
    });
  } else if (Platform.OS === 'ios' && value) {
    control = (
      <View style={{ alignItems: 'flex-start' }}>
        <DateTimePicker value={now} mode={mode} display="compact" locale="en_GB" themeVariant={dark ? 'dark' : 'light'} accentColor={c.pri} onValueChange={picked} {...limits} />
      </View>
    );
  } else {
    const open = () => (Platform.OS === 'ios' ? onChange(asText(now)) : DateTimePickerAndroid.open({ value: now, mode, is24Hour: true, onValueChange: picked, ...limits }));
    control = (
      <Pressable role="button" aria-label={`${label}, ${value}`} onPress={open} style={[box, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }]}>
        <Txt size={16} mut={!value} style={{ flexShrink: 1 }}>{value ? (day ? fullDate(t, value) : value) : t('Choose')}</Txt>
        <Icon name={day ? 'cal' : 'clock'} size={20} color={c.mut} />
      </Pressable>
    );
  }
  return <View style={[{ flex: 1, minWidth: 0 }, style]}><Labeled label={label}>{control}</Labeled></View>;
};

export const DateField = (props: Props) => <Picker {...props} mode="date" />;
export const TimeField = (props: Props) => <Picker {...props} mode="time" />;
