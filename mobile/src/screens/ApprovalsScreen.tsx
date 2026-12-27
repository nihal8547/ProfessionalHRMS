import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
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

export const ApprovalsScreen: React.FC = () => {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchPending = useCallback(async () => {
    try {
      const res = await api.get('/approvals/pending');
      setItems(res.data?.data || []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchPending();
  }, [fetchPending]);

  const handleAction = async (item: any, action: 'APPROVE' | 'REJECT') => {
    const isApprove = action === 'APPROVE';
    try {
      if (item.type === 'LEAVE') {
        await api.patch(`/leaves/${item.id}/status`, { status: isApprove ? 'APPROVED' : 'REJECTED' });
      } else if (item.type === 'LOAN') {
        await api.patch(`/loans/${item.id}/status`, { status: isApprove ? 'ACTIVE' : 'REJECTED' });
      } else if (item.type === 'EXPENSE') {
        await api.patch(`/expenses/${item.id}/status`, { status: isApprove ? 'APPROVED' : 'REJECTED' });
      } else if (item.type === 'OVERTIME') {
        await api.put(`/overtime/${item.id}`, { status: isApprove ? 'APPROVED' : 'REJECTED' });
      }
      Alert.alert('Success', `${item.type} request ${isApprove ? 'approved' : 'rejected'}.`);
      await fetchPending();
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || 'Action failed.');
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <CompanyHeader subtitle="Approvals Inbox" />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchPending();
            }}
            tintColor={COLORS.orange}
          />
        }
      >
        {loading ? (
          <ActivityIndicator color={COLORS.orange} style={{ marginTop: 32 }} />
        ) : items.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="checkmark-done-circle-outline" size={36} color={COLORS.emerald} />
            <Text style={styles.emptyTitle}>All Caught Up</Text>
            <Text style={styles.emptySub}>No pending approvals in your company right now.</Text>
          </View>
        ) : (
          items.map((item, idx) => (
            <FadeInSlide key={`${item.type}-${item.id}`} delay={idx * 45}>
              <View style={[styles.card, SHADOWS.card]}>
                <View style={styles.topRow}>
                  <View style={styles.typeBadge}>
                    <Text style={styles.typeBadgeText}>{item.type}</Text>
                  </View>
                  <Text style={styles.amount}>{item.amountOrDuration}</Text>
                </View>
                <Text style={styles.empName}>
                  {item.employee?.firstName} {item.employee?.lastName}
                </Text>
                <Text style={styles.details}>
                  {item.employee?.empCode} • {item.details}
                </Text>

                <View style={styles.btnRow}>
                  <View style={{ flex: 1 }}>
                    <ScalePressable onPress={() => handleAction(item, 'REJECT')}>
                      <View style={[styles.actionBtn, { backgroundColor: COLORS.roseSoft }]}>
                        <Text style={[styles.actionText, { color: COLORS.rose }]}>Reject</Text>
                      </View>
                    </ScalePressable>
                  </View>
                  <View style={{ flex: 1 }}>
                    <ScalePressable onPress={() => handleAction(item, 'APPROVE')}>
                      <View style={[styles.actionBtn, { backgroundColor: COLORS.emerald }]}>
                        <Text style={[styles.actionText, { color: '#FFFFFF' }]}>Approve</Text>
                      </View>
                    </ScalePressable>
                  </View>
                </View>
              </View>
            </FadeInSlide>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  scroll: { flex: 1 },
  content: { padding: 16, gap: 12, paddingBottom: 32 },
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
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 6,
  },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  typeBadge: {
    backgroundColor: COLORS.orangeSoft,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 8,
  },
  typeBadgeText: { fontSize: 11, fontWeight: '700', color: COLORS.orange },
  amount: { fontSize: 13, fontWeight: '700', color: COLORS.text },
  empName: { fontSize: 15, fontWeight: '700', color: COLORS.text, marginTop: 4 },
  details: { fontSize: 12, color: COLORS.textMuted },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 10 },
  actionBtn: {
    flex: 1,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionText: { fontSize: 13, fontWeight: '700' },
});
