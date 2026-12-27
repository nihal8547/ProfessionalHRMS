import React, { useCallback, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api from '../lib/api';
import { COLORS } from '../theme/colors';
import { days, errorText, shortDate } from '../lib/format';
import { Button, Card, inputStyle, Label, LoadFailed, Loading, Message, Screen, SectionTitle, StatusChip } from '../components/ui';
import { DateField } from '../components/DateField';

const LEAVE_TYPES = [
  { value: 'ANNUAL', label: 'Annual' },
  { value: 'SICK', label: 'Sick' },
  { value: 'HAJJ', label: 'Hajj' },
  { value: 'UNPAID', label: 'Unpaid' },
];

const typeName = (value: string) => LEAVE_TYPES.find((t) => t.value === value)?.label || value.charAt(0) + value.slice(1).toLowerCase();

const countDays = (from: string, to: string) =>
  from && to ? Math.round((Date.parse(to) - Date.parse(from)) / 86400000) + 1 : 0;

export const LeavesScreen: React.FC = () => {
  const [leaves, setLeaves] = useState<any[]>([]);
  const [balance, setBalance] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [leaveType, setLeaveType] = useState('ANNUAL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchLeaves = useCallback(async () => {
    try {
      const [list, dash] = await Promise.all([api.get('/ess/leaves'), api.get('/ess/dashboard').catch(() => null)]);
      setLeaves(list.data?.data || []);
      if (dash?.data?.data) setBalance(dash.data.data.leaveBalance);
      setFailed(false);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { fetchLeaves(); }, [fetchLeaves]));

  const count = countDays(startDate, endDate);

  const handleApply = async () => {
    if (count < 1) {
      Alert.alert('Choose the days', 'Choose the first and the last day of your leave.');
      return;
    }
    try {
      setSubmitting(true);
      await api.post('/ess/leaves', { leaveType, startDate, endDate, daysRequested: count, reason: reason.trim() });
      setStartDate('');
      setEndDate('');
      setReason('');
      Alert.alert('Request sent', 'You will see the answer on this page.');
      await fetchLeaves();
    } catch (err: any) {
      Alert.alert('Request not sent', errorText(err, 'Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = (id: string) => {
    Alert.alert('Cancel this request?', undefined, [
      { text: 'Keep it', style: 'cancel' },
      {
        text: 'Cancel request',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.delete(`/ess/leaves/${id}`);
            await fetchLeaves();
          } catch (err: any) {
            Alert.alert('Request not cancelled', errorText(err, 'Please try again.'));
          }
        },
      },
    ]);
  };

  const used = balance?.total ? Math.min(100, (Number(balance.used) / Number(balance.total)) * 100) : 0;

  return (
    <Screen
      title={balance ? `${days(Number(balance.remaining))} left` : 'Leave'}
      subtitle={balance ? `${balance.used} of ${balance.total} days used` : undefined}
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true);
        fetchLeaves();
      }}
    >
      {balance && (
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${used}%` }]} />
        </View>
      )}

      <Card title="Ask for leave" style={styles.form}>
        <View style={styles.types}>
          {LEAVE_TYPES.map((t) => {
            const on = leaveType === t.value;
            return (
              <Pressable key={t.value} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => setLeaveType(t.value)} style={[styles.type, on && styles.typeOn]}>
                <Text style={[styles.typeText, on && { color: '#FFFFFF' }]}>{t.label}</Text>
              </Pressable>
            );
          })}
        </View>
        <View style={styles.dates}>
          <DateField
            label="First day"
            value={startDate}
            onChange={(value) => {
              setStartDate(value);
              if (!endDate || endDate < value) setEndDate(value);
            }}
          />
          <DateField label="Last day" value={endDate} onChange={setEndDate} min={startDate || undefined} />
        </View>
        <View>
          <Label>Reason (optional)</Label>
          <TextInput style={[inputStyle, styles.reason]} accessibilityLabel="Reason" multiline value={reason} onChangeText={setReason} />
        </View>
        <Button label={count > 0 ? `Send request for ${days(count)}` : 'Send request'} onPress={handleApply} loading={submitting} />
      </Card>

      <SectionTitle>My requests</SectionTitle>
      {loading ? (
        <Loading />
      ) : failed ? (
        <LoadFailed onRetry={fetchLeaves} />
      ) : leaves.length === 0 ? (
        <Message title="No requests yet" />
      ) : (
        <Card style={styles.list}>
          {leaves.map((item, i) => (
            <View key={item.id} style={[styles.item, i === leaves.length - 1 && { borderBottomWidth: 0 }]}>
              <View style={styles.itemTop}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemName}>{typeName(item.leaveType)}, {days(Number(item.daysRequested))}</Text>
                  <Text style={styles.itemText}>{shortDate(item.startDate)} to {shortDate(item.endDate)}</Text>
                  {item.reason ? <Text style={styles.itemText}>{item.reason}</Text> : null}
                </View>
                <StatusChip status={item.status} />
              </View>
              {item.status === 'PENDING' && (
                <Pressable accessibilityRole="button" onPress={() => handleCancel(item.id)} style={styles.cancel}>
                  <Text style={styles.cancelText}>Cancel request</Text>
                </Pressable>
              )}
            </View>
          ))}
        </Card>
      )}
    </Screen>
  );
};

const styles = StyleSheet.create({
  track: { height: 8, borderRadius: 4, backgroundColor: COLORS.border, overflow: 'hidden' },
  fill: { height: 8, backgroundColor: COLORS.bar },
  form: { gap: 14 },
  types: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  type: { minHeight: 46, justifyContent: 'center', paddingHorizontal: 15, borderRadius: 10, borderWidth: 1, borderColor: COLORS.border },
  typeOn: { backgroundColor: COLORS.deep, borderColor: COLORS.deep },
  typeText: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  dates: { flexDirection: 'row', gap: 12 },
  reason: { minHeight: 76, paddingTop: 12, textAlignVertical: 'top' },
  list: { paddingVertical: 4 },
  item: { paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  itemTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  itemName: { fontSize: 16, fontWeight: '600', color: COLORS.text },
  itemText: { fontSize: 14, color: COLORS.textMuted, marginTop: 2 },
  cancel: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  cancelText: { fontSize: 15, fontWeight: '600', color: COLORS.badText },
});
