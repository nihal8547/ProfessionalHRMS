import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import api, { resolveMediaUrl } from '../lib/api';
import { COLORS } from '../theme/colors';
import { clockTime, days, errorText, longDay, money, qatarDate } from '../lib/format';
import { Avatar, Sadu, Screen } from '../components/ui';

const span = (minutes: number) => {
  const total = Math.max(0, Math.round(minutes));
  return total < 60 ? `${total} min` : `${Math.floor(total / 60)} h ${total % 60} min`;
};

export const HomeScreen: React.FC = () => {
  const { user, isManagerOrAdmin } = useAuth();
  const navigation = useNavigation<any>();
  const [dashboard, setDashboard] = useState<any>(null);
  const [today, setToday] = useState<any>(null);
  const [latestPay, setLatestPay] = useState<any>(null);
  const [waiting, setWaiting] = useState<number | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [punching, setPunching] = useState(false);
  const [now, setNow] = useState(() => new Date());

  const fetchData = useCallback(async () => {
    try {
      const [dash, attendance, pay, approvals] = await Promise.all([
        api.get('/ess/dashboard').catch(() => null),
        api.get('/ess/attendance/today').catch(() => null),
        api.get('/ess/payslips').catch(() => null),
        isManagerOrAdmin ? api.get('/approvals/pending').catch(() => null) : null,
      ]);
      if (dash?.data?.data) setDashboard(dash.data.data);
      if (attendance?.data?.data) setToday(attendance.data.data);
      if (pay?.data?.data) setLatestPay(pay.data.data[0] || null);
      if (approvals?.data?.data) setWaiting(approvals.data.data.length);
    } finally {
      setRefreshing(false);
    }
  }, [isManagerOrAdmin]);

  useFocusEffect(useCallback(() => { fetchData(); }, [fetchData]));

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 20000);
    return () => clearInterval(timer);
  }, []);

  const handlePunch = async () => {
    try {
      setPunching(true);
      let coords: { latitude?: number; longitude?: number } = {};
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }).catch(() => null);
        if (loc?.coords) coords = { latitude: loc.coords.latitude, longitude: loc.coords.longitude };
      }
      const res = await api.post('/ess/attendance/punch', coords);
      const wasOut = res.data?.data?.action === 'CLOCK_OUT';
      Alert.alert(wasOut ? 'You punched out' : 'You punched in', `Saved at ${clockTime(new Date())}.`);
      setNow(new Date());
      await fetchData();
    } catch (err: any) {
      Alert.alert('Punch not saved', errorText(err, 'Please try again.'));
    } finally {
      setPunching(false);
    }
  };

  const fullName = user?.employee
    ? `${user.employee.firstName} ${user.employee.lastName}`
    : user?.name || user?.email?.split('@')[0] || '';
  const hour = Number(clockTime(now).slice(0, 2));
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const checkIn = today?.record?.checkIn;
  const checkOut = today?.record?.checkOut;
  const isIn = Boolean(checkIn) && !checkOut;
  const shift = dashboard?.upcomingShifts?.find((s: any) => String(s.date).slice(0, 10) === qatarDate(now));
  const shiftText = !shift
    ? 'No shift is planned today'
    : shift.isOffDay
    ? 'Today is your rest day'
    : shift.shift?.startTime
    ? `Your shift is ${shift.shift.startTime} to ${shift.shift.endTime}`
    : shift.shift?.name || '';
  const leaveLeft = dashboard?.leaveBalance?.remaining;

  const tiles: { name: string; detail: string; icon: keyof typeof Ionicons.glyphMap; to: string }[] = [
    { name: 'Leave', detail: leaveLeft != null ? `${days(Number(leaveLeft))} left` : 'Ask for time off', icon: 'calendar-outline', to: 'Leaves' },
    { name: 'Pay', detail: latestPay ? `${money(latestPay.netSalary)} QAR` : 'Your payslips', icon: 'cash-outline', to: 'Payslips' },
    { name: 'ID card', detail: 'Show at the gate', icon: 'card-outline', to: 'DigitalId' },
    isManagerOrAdmin
      ? { name: 'Approvals', detail: waiting == null ? 'Requests' : `${waiting} waiting`, icon: 'checkmark-outline', to: 'Approvals' }
      : { name: 'Me', detail: 'My details', icon: 'person-outline', to: 'Profile' },
  ];

  return (
    <Screen
      title={`${greeting}, ${fullName.split(' ')[0]}`}
      subtitle={longDay(now)}
      right={<Avatar name={fullName} uri={resolveMediaUrl(user?.employee?.profileImageUrl)} />}
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true);
        fetchData();
      }}
    >
      {user?.employee && (
        <View style={styles.punchCard}>
          <View style={styles.punchBody}>
            <Text style={styles.punchText}>
              {checkOut
                ? `In at ${clockTime(checkIn)}, out at ${clockTime(checkOut)}`
                : isIn
                ? `You came in at ${clockTime(checkIn)}`
                : 'You have not punched in'}
            </Text>
            <Text style={styles.punchTime}>
              {checkIn ? span(((checkOut ? new Date(checkOut) : now).getTime() - new Date(checkIn).getTime()) / 60000) : clockTime(now)}
            </Text>
            {checkOut ? (
              <Text style={styles.punchText}>Your day is saved</Text>
            ) : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={isIn ? 'Punch out' : 'Punch in'}
                onPress={handlePunch}
                disabled={punching}
                style={({ pressed }) => [styles.punchButton, pressed && { transform: [{ scale: 0.97 }] }]}
              >
                {punching ? (
                  <ActivityIndicator color={COLORS.deep} size="large" />
                ) : (
                  <>
                    <Ionicons name="finger-print" size={36} color={COLORS.deep} />
                    <Text style={styles.punchLabel}>{isIn ? 'Punch out' : 'Punch in'}</Text>
                  </>
                )}
              </Pressable>
            )}
            {!!shiftText && <Text style={styles.punchText}>{shiftText}</Text>}
          </View>
          <Sadu height={12} />
        </View>
      )}

      <View style={styles.tiles}>
        {tiles.map((tile) => (
          <Pressable key={tile.name} accessibilityRole="button" onPress={() => navigation.navigate(tile.to)} style={({ pressed }) => [styles.tile, pressed && { opacity: 0.7 }]}>
            <Ionicons name={tile.icon} size={23} color={COLORS.primary} />
            <Text style={styles.tileName}>{tile.name}</Text>
            <Text style={styles.tileDetail} numberOfLines={1}>{tile.detail}</Text>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  punchCard: { backgroundColor: COLORS.deep, borderRadius: 18, overflow: 'hidden' },
  punchBody: { alignItems: 'center', gap: 6, paddingVertical: 24, paddingHorizontal: 18 },
  punchText: { color: COLORS.onDeep, fontSize: 15, textAlign: 'center' },
  punchTime: { color: '#FFFFFF', fontSize: 38, fontWeight: '600', fontVariant: ['tabular-nums'] },
  punchButton: {
    width: 158,
    height: 158,
    borderRadius: 79,
    borderWidth: 9,
    borderColor: '#1F5457',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginVertical: 14,
  },
  punchLabel: { fontSize: 18, fontWeight: '600', color: COLORS.deep },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: { flexGrow: 1, flexBasis: '46%', backgroundColor: COLORS.card, borderRadius: 16, padding: 16, gap: 3 },
  tileName: { fontSize: 17, fontWeight: '600', color: COLORS.text, marginTop: 6 },
  tileDetail: { fontSize: 14, color: COLORS.textMuted },
});
