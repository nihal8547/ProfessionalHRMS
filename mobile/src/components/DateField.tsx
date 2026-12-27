import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../theme/colors';
import { fullDate } from '../lib/format';
import { inputStyle, Label } from './ui';

const WEEK = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const iso = (y: number, m: number, d: number) => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

/** A box that opens a month calendar. The value is YYYY-MM-DD. */
export const DateField: React.FC<{ label: string; value: string; onChange: (value: string) => void; min?: string }> = ({ label, value, onChange, min }) => {
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState({ year: 2000, month: 0 });

  const openCalendar = () => {
    const start = value || min ? new Date(`${value || min}T00:00:00`) : new Date();
    setShown({ year: start.getFullYear(), month: start.getMonth() });
    setOpen(true);
  };

  const move = (step: number) => {
    const next = new Date(shown.year, shown.month + step, 1);
    setShown({ year: next.getFullYear(), month: next.getMonth() });
  };

  const blanks = new Date(shown.year, shown.month, 1).getDay();
  const count = new Date(shown.year, shown.month + 1, 0).getDate();
  const cells = [...Array(blanks).fill(0), ...Array.from({ length: count }, (_, i) => i + 1)];

  return (
    <View style={styles.flex}>
      <Label>{label}</Label>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}, ${value ? fullDate(value) : 'not chosen'}`} onPress={openCalendar} style={[inputStyle, styles.box]}>
        <Text style={[styles.boxText, !value && { color: COLORS.textMuted }]} numberOfLines={1}>
          {value ? value.split('-').reverse().join('/') : 'Choose'}
        </Text>
        <Ionicons name="calendar-outline" size={19} color={COLORS.primary} />
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.overlay} onPress={() => setOpen(false)}>
          <Pressable style={styles.sheet}>
            <View style={styles.head}>
              <Pressable accessibilityLabel="Month before" onPress={() => move(-1)} style={styles.arrow}>
                <Ionicons name="chevron-back" size={22} color={COLORS.primary} />
              </Pressable>
              <Text style={styles.month}>
                {new Date(shown.year, shown.month, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}
              </Text>
              <Pressable accessibilityLabel="Next month" onPress={() => move(1)} style={styles.arrow}>
                <Ionicons name="chevron-forward" size={22} color={COLORS.primary} />
              </Pressable>
            </View>
            <View style={styles.grid}>
              {WEEK.map((d) => <Text key={d} style={styles.week}>{d}</Text>)}
              {cells.map((d, i) => {
                if (!d) return <View key={i} style={styles.cell} />;
                const day = iso(shown.year, shown.month, d);
                const off = !!min && day < min;
                const on = day === value;
                return (
                  <Pressable
                    key={i}
                    accessibilityLabel={fullDate(day)}
                    accessibilityState={{ selected: on, disabled: off }}
                    disabled={off}
                    onPress={() => {
                      onChange(day);
                      setOpen(false);
                    }}
                    style={[styles.cell, on && styles.cellOn]}
                  >
                    <Text style={[styles.day, off && { color: COLORS.input }, on && { color: '#FFFFFF' }]}>{d}</Text>
                  </Pressable>
                );
              })}
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  box: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  boxText: { fontSize: 16, color: COLORS.text },
  overlay: { flex: 1, backgroundColor: 'rgba(11,59,63,0.6)', alignItems: 'center', justifyContent: 'center', padding: 18 },
  sheet: { width: '100%', maxWidth: 360, backgroundColor: COLORS.card, borderRadius: 16, padding: 14 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  arrow: { width: 46, height: 46, alignItems: 'center', justifyContent: 'center' },
  month: { fontSize: 17, fontWeight: '600', color: COLORS.text },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  week: { width: '14.28%', textAlign: 'center', fontSize: 13, color: COLORS.textMuted, paddingVertical: 6 },
  cell: { width: '14.28%', height: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 10 },
  cellOn: { backgroundColor: COLORS.primary },
  day: { fontSize: 16, color: COLORS.text },
});
