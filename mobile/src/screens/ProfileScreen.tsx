import React from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert, SafeAreaView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { COLORS } from '../theme/colors';
import { CompanyHeader } from '../components/CompanyHeader';

export const ProfileScreen: React.FC = () => {
  const { user, company, logout } = useAuth();
  const emp = user?.employee;

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: logout },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <CompanyHeader subtitle="My Profile & Company" />

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Employee Details</Text>
          <InfoRow label="Name" value={emp ? `${emp.firstName} ${emp.lastName}` : user?.name || user?.email} />
          <InfoRow label="Email" value={user?.email} />
          <InfoRow label="Role" value={user?.role?.replace(/_/g, ' ')} />
          {emp?.empCode && <InfoRow label="Employee Code" value={emp.empCode} />}
          {emp?.department && <InfoRow label="Department" value={emp.department} />}
          {emp?.designation && <InfoRow label="Designation" value={emp.designation} />}
          {emp?.qidNumber && <InfoRow label="QID Number" value={emp.qidNumber} />}
          {emp?.phone && <InfoRow label="Phone" value={emp.phone} />}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Assigned Company</Text>
          <InfoRow label="Company (EN)" value={company?.nameEn || 'Platform Workspace'} />
          {company?.nameAr && <InfoRow label="Company (AR)" value={company.nameAr} />}
          {company?.crNumber && <InfoRow label="CR Number" value={company.crNumber} />}
        </View>

        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={18} color={COLORS.rose} />
          <Text style={styles.logoutText}>Sign Out</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

const InfoRow = ({ label, value }: { label: string; value?: string | null }) => (
  <View style={styles.row}>
    <Text style={styles.rowLabel}>{label}</Text>
    <Text style={styles.rowValue}>{value || '—'}</Text>
  </View>
);

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  scroll: { flex: 1 },
  content: { padding: 16, gap: 14, paddingBottom: 32 },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: COLORS.text, marginBottom: 4 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.background,
  },
  rowLabel: { fontSize: 12, color: COLORS.textMuted },
  rowValue: { fontSize: 13, fontWeight: '600', color: COLORS.text, maxWidth: '62%', textAlign: 'right' },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.roseSoft,
    borderRadius: 14,
    height: 48,
    marginTop: 6,
  },
  logoutText: { fontSize: 14, fontWeight: '700', color: COLORS.rose },
});
