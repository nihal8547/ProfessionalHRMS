import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
  RefreshControl,
  ActivityIndicator,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import api from '../lib/api';
import { COLORS, SHADOWS } from '../theme/colors';
import { CompanyHeader } from '../components/CompanyHeader';
import { FadeInSlide, ScalePressable } from '../components/Motion';

const LEAVE_TYPES = ['ANNUAL', 'SICK', 'EMERGENCY', 'UNPAID'] as const;

export const LeavesScreen: React.FC = () => {
  const [leaves, setLeaves] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  const [leaveType, setLeaveType] = useState<string>('ANNUAL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchLeaves = useCallback(async () => {
    try {
      const res = await api.get('/ess/leaves');
      setLeaves(res.data?.data || []);
    } catch {
      setLeaves([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchLeaves();
  }, [fetchLeaves]);

  const handleApply = async () => {
    if (!startDate.trim() || !endDate.trim()) {
      Alert.alert('Required', 'Please enter Start Date and End Date (YYYY-MM-DD).');
      return;
    }
    try {
      setSubmitting(true);
      await api.post('/ess/leaves', {
        leaveType,
        startDate: startDate.trim(),
        endDate: endDate.trim(),
        reason: reason.trim(),
      });
      setModalOpen(false);
      setStartDate('');
      setEndDate('');
      setReason('');
      Alert.alert('Submitted', 'Your leave request has been submitted.');
      await fetchLeaves();
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || 'Could not submit leave request.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = (id: string) => {
    Alert.alert('Cancel Leave', 'Cancel this pending leave request?', [
      { text: 'No', style: 'cancel' },
      {
        text: 'Yes, Cancel',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.delete(`/ess/leaves/${id}`);
            await fetchLeaves();
          } catch (err: any) {
            Alert.alert('Error', err?.response?.data?.message || 'Could not cancel request.');
          }
        },
      },
    ]);
  };

  const statusColor = (status: string) => {
    if (status === 'APPROVED') return { bg: COLORS.emeraldSoft, text: COLORS.emerald };
    if (status === 'REJECTED') return { bg: COLORS.roseSoft, text: COLORS.rose };
    return { bg: COLORS.orangeSoft, text: COLORS.orange };
  };

  return (
    <SafeAreaView style={styles.safe}>
      <CompanyHeader
        subtitle="Leaves & Vacations"
        rightSlot={
          <TouchableOpacity style={styles.addBtn} onPress={() => setModalOpen(true)}>
            <Ionicons name="add" size={16} color="#FFFFFF" />
            <Text style={styles.addBtnText}>Apply</Text>
          </TouchableOpacity>
        }
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchLeaves();
            }}
            tintColor={COLORS.orange}
          />
        }
      >
        {loading ? (
          <ActivityIndicator color={COLORS.orange} style={{ marginTop: 32 }} />
        ) : leaves.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="calendar-outline" size={34} color={COLORS.textMuted} />
            <Text style={styles.emptyTitle}>No Leave Requests</Text>
            <Text style={styles.emptySub}>Tap Apply above to request annual or sick leave.</Text>
          </View>
        ) : (
          leaves.map((item, idx) => {
            const st = statusColor(item.status);
            return (
              <FadeInSlide key={item.id} delay={idx * 45}>
                <View style={[styles.card, SHADOWS.card]}>
                  <View style={styles.cardTop}>
                    <Text style={styles.leaveType}>{item.leaveType} Leave</Text>
                    <View style={[styles.badge, { backgroundColor: st.bg }]}>
                      <Text style={[styles.badgeText, { color: st.text }]}>{item.status}</Text>
                    </View>
                  </View>
                  <Text style={styles.dates}>
                    {String(item.startDate).slice(0, 10)} → {String(item.endDate).slice(0, 10)} ({item.daysRequested} days)
                  </Text>
                  {item.reason ? <Text style={styles.reason}>{item.reason}</Text> : null}
                  {item.status === 'PENDING' && (
                    <ScalePressable onPress={() => handleCancel(item.id)}>
                      <View style={styles.cancelBtn}>
                        <Text style={styles.cancelText}>Cancel Request</Text>
                      </View>
                    </ScalePressable>
                  )}
                </View>
              </FadeInSlide>
            );
          })
        )}
      </ScrollView>

      <Modal visible={modalOpen} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Apply for Leave</Text>
              <TouchableOpacity onPress={() => setModalOpen(false)}>
                <Ionicons name="close" size={22} color={COLORS.textMuted} />
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>Leave Type</Text>
            <View style={styles.typeRow}>
              {LEAVE_TYPES.map((t) => (
                <TouchableOpacity
                  key={t}
                  style={[styles.typeChip, leaveType === t && styles.typeChipActive]}
                  onPress={() => setLeaveType(t)}
                >
                  <Text style={[styles.typeChipText, leaveType === t && styles.typeChipTextActive]}>
                    {t}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>Start Date (YYYY-MM-DD)</Text>
            <TextInput
              style={styles.input}
              placeholder="2026-12-28"
              placeholderTextColor={COLORS.textMuted}
              value={startDate}
              onChangeText={setStartDate}
            />

            <Text style={styles.label}>End Date (YYYY-MM-DD)</Text>
            <TextInput
              style={styles.input}
              placeholder="2026-12-30"
              placeholderTextColor={COLORS.textMuted}
              value={endDate}
              onChangeText={setEndDate}
            />

            <Text style={styles.label}>Reason</Text>
            <TextInput
              style={[styles.input, { height: 76, textAlignVertical: 'top', paddingTop: 10 }]}
              placeholder="Optional reason..."
              placeholderTextColor={COLORS.textMuted}
              multiline
              value={reason}
              onChangeText={setReason}
            />

            <TouchableOpacity
              style={[styles.submitBtn, submitting && { opacity: 0.7 }]}
              onPress={handleApply}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.submitBtnText}>Submit Leave Request</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  scroll: { flex: 1 },
  content: { padding: 16, gap: 12, paddingBottom: 32 },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primaryDark,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  addBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  emptyCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 36,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 6,
  },
  emptyTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text, marginTop: 6 },
  emptySub: { fontSize: 12, color: COLORS.textMuted, textAlign: 'center' },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 6,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  leaveType: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  badge: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 20 },
  badgeText: { fontSize: 11, fontWeight: '700' },
  dates: { fontSize: 12, color: COLORS.textMuted, fontWeight: '500' },
  reason: { fontSize: 12, color: COLORS.text, marginTop: 2 },
  cancelBtn: { alignSelf: 'flex-start', marginTop: 6, paddingVertical: 4 },
  cancelText: { fontSize: 12, fontWeight: '600', color: COLORS.rose },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  modalCard: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 20,
    gap: 10,
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  modalTitle: { fontSize: 17, fontWeight: '700', color: COLORS.text },
  label: { fontSize: 12, fontWeight: '600', color: COLORS.text, marginTop: 4 },
  typeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  typeChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  typeChipActive: { backgroundColor: COLORS.orangeSoft, borderColor: COLORS.orange },
  typeChipText: { fontSize: 12, fontWeight: '600', color: COLORS.textMuted },
  typeChipTextActive: { color: COLORS.orange },
  input: {
    height: 44,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    backgroundColor: COLORS.background,
    color: COLORS.text,
    fontSize: 14,
  },
  submitBtn: {
    backgroundColor: COLORS.primaryDark,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  submitBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
});
