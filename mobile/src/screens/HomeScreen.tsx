import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
  Alert,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import api from '../lib/api';
import { COLORS, SHADOWS } from '../theme/colors';
import { CompanyHeader } from '../components/CompanyHeader';
import { FadeInSlide, ScalePressable, PulseDot } from '../components/Motion';

export const HomeScreen: React.FC = () => {
  const { user, company, isManagerOrAdmin } = useAuth();
  const navigation = useNavigation<any>();
  const [dashboard, setDashboard] = useState<any>(null);
  const [todayAttendance, setTodayAttendance] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [punching, setPunching] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const [dashRes, attRes] = await Promise.all([
        api.get('/ess/dashboard').catch(() => null),
        api.get('/ess/attendance/today').catch(() => null),
      ]);
      if (dashRes?.data?.data) setDashboard(dashRes.data.data);
      if (attRes?.data?.data) setTodayAttendance(attRes.data.data);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handlePunch = async () => {
    try {
      setPunching(true);
      let coords: { latitude?: number; longitude?: number } = {};
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const loc = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        }).catch(() => null);
        if (loc?.coords) {
          coords = {
            latitude: loc.coords.latitude,
            longitude: loc.coords.longitude,
          };
        }
      }

      const res = await api.post('/ess/attendance/punch', coords);
      Alert.alert('Attendance Recorded', res.data?.message || 'Punch saved successfully.');
      await fetchData();
    } catch (err: any) {
      Alert.alert(
        'Punch Failed',
        err?.response?.data?.message || 'Could not record attendance.'
      );
    } finally {
      setPunching(false);
    }
  };

  const employeeName = user?.employee
    ? `${user.employee.firstName} ${user.employee.lastName}`
    : user?.name || user?.email?.split('@')[0] || 'Team Member';

  const hasCheckedIn = Boolean(todayAttendance?.checkIn);
  const hasCheckedOut = Boolean(todayAttendance?.checkOut);

  const formatTime = (iso?: string | null) => {
    if (!iso) return '--:--';
    try {
      return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '--:--';
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <CompanyHeader
        subtitle={`${company?.nameEn ? user?.employee?.department || user?.role?.replace(/_/g, ' ') : 'Workspace'}`}
        rightSlot={
          <ScalePressable onPress={() => navigation.navigate('DigitalId')}>
            <View style={styles.idChip}>
              <Ionicons name="qr-code-outline" size={15} color={COLORS.orange} />
              <Text style={styles.idChipText}>ID Card</Text>
            </View>
          </ScalePressable>
        }
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchData();
            }}
            tintColor={COLORS.orange}
          />
        }
      >
        {/* Executive Dark Hero Banner */}
        <FadeInSlide delay={40}>
          <View style={[styles.heroCard, SHADOWS.elevated]}>
            <View style={styles.heroTop}>
              <View style={styles.heroBadge}>
                <PulseDot color={COLORS.orange} size={6} />
                <Text style={styles.heroBadgeText}>
                  {company?.nameEn || 'Alfa HRMS'}
                </Text>
              </View>
              <Text style={styles.heroCode}>
                {user?.employee?.empCode || user?.role?.replace(/_/g, ' ')}
              </Text>
            </View>
            <Text style={styles.greeting}>Welcome back, {employeeName}</Text>
            <Text style={styles.greetingSub}>
              {user?.employee?.designation || user?.role?.replace(/_/g, ' ')} •{' '}
              {new Date().toLocaleDateString('en-GB', {
                weekday: 'short',
                day: 'numeric',
                month: 'short',
              })}
            </Text>
          </View>
        </FadeInSlide>

        {/* Attendance Punch Card */}
        {user?.employee && (
          <FadeInSlide delay={110}>
            <View style={[styles.punchCard, SHADOWS.card]}>
              <View style={styles.punchHeader}>
                <View>
                  <Text style={styles.punchTitle}>Today&apos;s Attendance</Text>
                  <Text style={styles.punchDate}>Tap below to record shift punch</Text>
                </View>
                <View
                  style={[
                    styles.statusBadge,
                    {
                      backgroundColor: hasCheckedOut
                        ? COLORS.emeraldSoft
                        : hasCheckedIn
                        ? COLORS.orangeSoft
                        : COLORS.blueSoft,
                    },
                  ]}
                >
                  {hasCheckedIn && !hasCheckedOut && <PulseDot color={COLORS.orange} size={6} />}
                  <Text
                    style={[
                      styles.statusBadgeText,
                      {
                        color: hasCheckedOut
                          ? COLORS.emerald
                          : hasCheckedIn
                          ? COLORS.orange
                          : COLORS.blue,
                      },
                    ]}
                  >
                    {hasCheckedOut ? 'Completed' : hasCheckedIn ? 'On Duty' : 'Not Punched'}
                  </Text>
                </View>
              </View>

              <View style={styles.timeRow}>
                <View style={styles.timeBox}>
                  <Text style={styles.timeLabel}>CHECK IN</Text>
                  <Text style={styles.timeValue}>{formatTime(todayAttendance?.checkIn)}</Text>
                </View>
                <View style={styles.timeBox}>
                  <Text style={styles.timeLabel}>CHECK OUT</Text>
                  <Text style={styles.timeValue}>{formatTime(todayAttendance?.checkOut)}</Text>
                </View>
              </View>

              {!hasCheckedOut && (
                <ScalePressable onPress={handlePunch} disabled={punching}>
                  <View
                    style={[
                      styles.punchBtn,
                      hasCheckedIn ? { backgroundColor: COLORS.rose } : SHADOWS.orangeGlow,
                      { backgroundColor: hasCheckedIn ? COLORS.rose : COLORS.orange },
                      punching && { opacity: 0.7 },
                    ]}
                  >
                    {punching ? (
                      <ActivityIndicator color="#FFFFFF" />
                    ) : (
                      <>
                        <Ionicons name="finger-print" size={22} color="#FFFFFF" />
                        <Text style={styles.punchBtnText}>
                          {hasCheckedIn ? 'Clock Out Now' : 'Clock In Now'}
                        </Text>
                      </>
                    )}
                  </View>
                </ScalePressable>
              )}
            </View>
          </FadeInSlide>
        )}

        {/* KPI Grid */}
        <FadeInSlide delay={180}>
          {loading ? (
            <ActivityIndicator color={COLORS.orange} style={{ marginVertical: 20 }} />
          ) : (
            <View style={styles.kpiGrid}>
              <View style={[styles.kpiCard, SHADOWS.card, { borderColor: 'rgba(247,147,30,0.28)' }]}>
                <View style={[styles.kpiIcon, { backgroundColor: COLORS.orange }]}>
                  <Ionicons name="calendar-outline" size={16} color="#FFFFFF" />
                </View>
                <Text style={styles.kpiLabel}>Leave Balance</Text>
                <Text style={styles.kpiValue}>
                  {dashboard?.leaveBalance ?? dashboard?.annualLeaveBalance ?? '--'}
                </Text>
                <Text style={styles.kpiSub}>Days available</Text>
              </View>

              <View style={[styles.kpiCard, SHADOWS.card, { borderColor: 'rgba(59,130,246,0.28)' }]}>
                <View style={[styles.kpiIcon, { backgroundColor: COLORS.blue }]}>
                  <Ionicons name="time-outline" size={16} color="#FFFFFF" />
                </View>
                <Text style={styles.kpiLabel}>Pending Leaves</Text>
                <Text style={styles.kpiValue}>{dashboard?.pendingLeaves ?? 0}</Text>
                <Text style={styles.kpiSub}>Awaiting approval</Text>
              </View>
            </View>
          )}
        </FadeInSlide>

        {/* Quick Actions */}
        <FadeInSlide delay={250}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.actionsGrid}>
            <View style={styles.actionCol}>
              <ScalePressable onPress={() => navigation.navigate('Leaves')}>
                <View style={[styles.actionTile, SHADOWS.card]}>
                  <View style={[styles.actionIconWrap, { backgroundColor: COLORS.orangeSoft }]}>
                    <Ionicons name="airplane-outline" size={20} color={COLORS.orange} />
                  </View>
                  <Text style={styles.actionLabel}>Apply Leave</Text>
                  <Text style={styles.actionSub}>Annual &amp; sick</Text>
                </View>
              </ScalePressable>
            </View>

            <View style={styles.actionCol}>
              <ScalePressable onPress={() => navigation.navigate('Payslips')}>
                <View style={[styles.actionTile, SHADOWS.card]}>
                  <View style={[styles.actionIconWrap, { backgroundColor: COLORS.emeraldSoft }]}>
                    <Ionicons name="document-text-outline" size={20} color={COLORS.emerald} />
                  </View>
                  <Text style={styles.actionLabel}>Payslips</Text>
                  <Text style={styles.actionSub}>Monthly salary</Text>
                </View>
              </ScalePressable>
            </View>

            <View style={styles.actionCol}>
              <ScalePressable onPress={() => navigation.navigate('DigitalId')}>
                <View style={[styles.actionTile, SHADOWS.card]}>
                  <View style={[styles.actionIconWrap, { backgroundColor: COLORS.indigoSoft }]}>
                    <Ionicons name="qr-code-outline" size={20} color={COLORS.indigo} />
                  </View>
                  <Text style={styles.actionLabel}>Digital ID</Text>
                  <Text style={styles.actionSub}>Company badge</Text>
                </View>
              </ScalePressable>
            </View>

            <View style={styles.actionCol}>
              {isManagerOrAdmin ? (
                <ScalePressable onPress={() => navigation.navigate('Approvals')}>
                  <View style={[styles.actionTile, SHADOWS.card]}>
                    <View style={[styles.actionIconWrap, { backgroundColor: COLORS.blueSoft }]}>
                      <Ionicons name="checkmark-done-circle-outline" size={20} color={COLORS.blue} />
                    </View>
                    <Text style={styles.actionLabel}>Approvals</Text>
                    <Text style={styles.actionSub}>Review requests</Text>
                  </View>
                </ScalePressable>
              ) : (
                <ScalePressable onPress={() => navigation.navigate('Profile')}>
                  <View style={[styles.actionTile, SHADOWS.card]}>
                    <View style={[styles.actionIconWrap, { backgroundColor: COLORS.blueSoft }]}>
                      <Ionicons name="person-outline" size={20} color={COLORS.blue} />
                    </View>
                    <Text style={styles.actionLabel}>My Profile</Text>
                    <Text style={styles.actionSub}>QID &amp; details</Text>
                  </View>
                </ScalePressable>
              )}
            </View>
          </View>
        </FadeInSlide>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  scroll: { flex: 1 },
  content: { padding: 16, paddingBottom: 34, gap: 14 },
  idChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: COLORS.orangeSoft,
    borderWidth: 1,
    borderColor: 'rgba(247, 147, 30, 0.25)',
  },
  idChipText: { fontSize: 12, fontWeight: '700', color: COLORS.orange },
  heroCard: {
    backgroundColor: COLORS.primaryDark,
    borderRadius: 20,
    padding: 18,
  },
  heroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.08)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  heroBadgeText: { color: '#FFFFFF', fontSize: 11, fontWeight: '600' },
  heroCode: { color: 'rgba(255,255,255,0.6)', fontSize: 11, fontWeight: '600' },
  greeting: { fontSize: 20, fontWeight: '800', color: '#FFFFFF', letterSpacing: -0.3 },
  greetingSub: { fontSize: 12, color: 'rgba(255,255,255,0.72)', marginTop: 4 },
  punchCard: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 14,
  },
  punchHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  punchTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  punchDate: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  statusBadgeText: { fontSize: 11, fontWeight: '700' },
  timeRow: { flexDirection: 'row', gap: 10 },
  timeBox: {
    flex: 1,
    backgroundColor: COLORS.background,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  timeLabel: { fontSize: 10, fontWeight: '700', color: COLORS.textMuted, letterSpacing: 0.6 },
  timeValue: { fontSize: 19, fontWeight: '800', color: COLORS.text, marginTop: 4 },
  punchBtn: {
    height: 50,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  punchBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  kpiGrid: { flexDirection: 'row', gap: 12 },
  kpiCard: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 15,
    borderWidth: 1,
  },
  kpiIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  kpiLabel: { fontSize: 12, color: COLORS.textMuted, fontWeight: '600' },
  kpiValue: { fontSize: 28, fontWeight: '800', color: COLORS.text, marginTop: 4 },
  kpiSub: { fontSize: 11, color: COLORS.textMuted, marginTop: 2 },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: COLORS.text, marginBottom: 10 },
  actionsGrid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5 },
  actionCol: { width: '50%', paddingHorizontal: 5, marginBottom: 10 },
  actionTile: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 6,
  },
  actionIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  actionLabel: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  actionSub: { fontSize: 11, color: COLORS.textMuted },
});
