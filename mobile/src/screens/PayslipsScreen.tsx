import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Modal,
  RefreshControl,
  ActivityIndicator,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import api from '../lib/api';
import { COLORS, SHADOWS } from '../theme/colors';
import { CompanyHeader } from '../components/CompanyHeader';
import { FadeInSlide, ScalePressable } from '../components/Motion';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const PayslipsScreen: React.FC = () => {
  const [payslips, setPayslips] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selected, setSelected] = useState<any>(null);

  const fetchPayslips = useCallback(async () => {
    try {
      const res = await api.get('/ess/payslips');
      setPayslips(res.data?.data || []);
    } catch {
      setPayslips([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchPayslips();
  }, [fetchPayslips]);

  return (
    <SafeAreaView style={styles.safe}>
      <CompanyHeader subtitle="Salary & Payslips" />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchPayslips();
            }}
            tintColor={COLORS.orange}
          />
        }
      >
        {loading ? (
          <ActivityIndicator color={COLORS.orange} style={{ marginTop: 32 }} />
        ) : payslips.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="receipt-outline" size={34} color={COLORS.textMuted} />
            <Text style={styles.emptyTitle}>No Payslips Yet</Text>
            <Text style={styles.emptySub}>Your processed monthly payslips will appear here.</Text>
          </View>
        ) : (
          payslips.map((p, idx) => {
            const monthLabel = `${MONTHS[(p.batch?.month || 1) - 1] || ''} ${p.batch?.year || ''}`;
            return (
              <FadeInSlide key={p.id} delay={idx * 45}>
                <ScalePressable onPress={() => setSelected(p)}>
                  <View style={[styles.card, SHADOWS.card]}>
                    <View>
                      <Text style={styles.month}>{monthLabel}</Text>
                      <Text style={styles.sub}>Status: {p.batch?.status || 'PROCESSED'}</Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={styles.net}>QAR {Number(p.netSalary || 0).toFixed(2)}</Text>
                      <Text style={styles.viewLink}>View Breakdown</Text>
                    </View>
                  </View>
                </ScalePressable>
              </FadeInSlide>
            );
          })
        )}
      </ScrollView>

      <Modal visible={Boolean(selected)} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                Payslip — {MONTHS[(selected?.batch?.month || 1) - 1] || ''} {selected?.batch?.year || ''}
              </Text>
              <TouchableOpacity onPress={() => setSelected(null)}>
                <Ionicons name="close" size={22} color={COLORS.textMuted} />
              </TouchableOpacity>
            </View>

            {selected && (
              <View style={styles.breakdown}>
                <Row label="Basic Salary" value={selected.basicSalary} />
                <Row label="Housing Allowance" value={selected.housingAllowance} />
                <Row label="Transport Allowance" value={selected.transportAllowance} />
                <Row label="Other Allowances" value={selected.otherAllowances} />
                <Row label="Overtime Pay" value={selected.extraHoursPay} />
                <Row label="Deductions" value={-(Number(selected.absenceDeduction || 0) + Number(selected.otherDeductions || 0))} isNeg />
                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>Net Salary</Text>
                  <Text style={styles.totalVal}>QAR {Number(selected.netSalary || 0).toFixed(2)}</Text>
                </View>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const Row = ({ label, value, isNeg }: { label: string; value: any; isNeg?: boolean }) => (
  <View style={styles.row}>
    <Text style={styles.rowLabel}>{label}</Text>
    <Text style={[styles.rowVal, isNeg && { color: COLORS.rose }]}>
      QAR {Number(value || 0).toFixed(2)}
    </Text>
  </View>
);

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
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  month: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  sub: { fontSize: 12, color: COLORS.textMuted, marginTop: 3 },
  net: { fontSize: 16, fontWeight: '800', color: COLORS.emerald },
  viewLink: { fontSize: 11, color: COLORS.orange, fontWeight: '600', marginTop: 3 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  modalCard: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 20,
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  modalTitle: { fontSize: 17, fontWeight: '700', color: COLORS.text },
  breakdown: { gap: 10 },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  rowLabel: { fontSize: 13, color: COLORS.textMuted },
  rowVal: { fontSize: 13, fontWeight: '600', color: COLORS.text },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 12,
    marginTop: 6,
  },
  totalLabel: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  totalVal: { fontSize: 17, fontWeight: '800', color: COLORS.emerald },
});
