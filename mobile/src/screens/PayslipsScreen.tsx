import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api from '../lib/api';
import { COLORS } from '../theme/colors';
import { money, monthName } from '../lib/format';
import { Card, LoadFailed, Loading, Message, Row, Screen, SectionTitle } from '../components/ui';

export const PayslipsScreen: React.FC = () => {
  const [payslips, setPayslips] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const fetchPayslips = useCallback(async () => {
    try {
      const res = await api.get('/ess/payslips');
      setPayslips(res.data?.data || []);
      setFailed(false);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { fetchPayslips(); }, [fetchPayslips]));

  const open = payslips.find((p) => p.id === selectedId) || payslips[0];
  const takenOff = open
    ? Number(open.absenceDeduction || 0) + Number(open.sickLeaveDeduction || 0) + Number(open.otherDeductions || 0)
    : 0;

  return (
    <Screen
      title="My pay"
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true);
        fetchPayslips();
      }}
    >
      {loading ? (
        <Loading />
      ) : failed ? (
        <LoadFailed onRetry={fetchPayslips} />
      ) : !open ? (
        <Message title="No payslips yet" text="Your first one shows here after payday." />
      ) : (
        <>
          <Card>
            <Text style={styles.month}>{monthName(open.batch)}</Text>
            <Text style={styles.net}>
              {money(open.netSalary)} <Text style={styles.unit}>QAR</Text>
            </Text>
            <Row label="Basic" value={money(open.basicSalary)} />
            <Row label="Housing" value={money(open.housingAllowance)} />
            <Row label="Transport" value={money(open.transportAllowance)} />
            <Row label="Other" value={money(open.otherAllowances)} />
            <Row label="Overtime" value={money(open.extraHoursPay)} />
            <Row label="Taken off" value={takenOff ? `-${money(takenOff)}` : '0'} last />
          </Card>

          {payslips.length > 1 && (
            <>
              <SectionTitle>All months</SectionTitle>
              <Card style={{ paddingVertical: 4 }}>
                {payslips.map((p, i) => (
                  <Pressable
                    key={p.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected: p.id === open.id }}
                    onPress={() => setSelectedId(p.id)}
                    style={[styles.item, i === payslips.length - 1 && { borderBottomWidth: 0 }]}
                  >
                    <Text style={[styles.itemMonth, p.id === open.id && { fontWeight: '600', color: COLORS.primary }]}>{monthName(p.batch)}</Text>
                    <Text style={styles.itemNet}>{money(p.netSalary)} QAR</Text>
                  </Pressable>
                ))}
              </Card>
            </>
          )}
        </>
      )}
    </Screen>
  );
};

const styles = StyleSheet.create({
  month: { fontSize: 15, color: COLORS.textMuted },
  net: { fontSize: 38, fontWeight: '600', color: COLORS.text, marginVertical: 4 },
  unit: { fontSize: 17, fontWeight: '400', color: COLORS.textMuted },
  item: { minHeight: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: COLORS.border },
  itemMonth: { fontSize: 16, color: COLORS.text },
  itemNet: { fontSize: 16, fontWeight: '600', color: COLORS.text },
});
