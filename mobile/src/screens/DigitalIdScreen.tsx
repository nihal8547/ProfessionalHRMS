import React from 'react';
import { View, Text, StyleSheet, Image, SafeAreaView } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { useAuth } from '../context/AuthContext';
import { resolveMediaUrl } from '../lib/api';
import { COLORS, SHADOWS } from '../theme/colors';
import { CompanyHeader } from '../components/CompanyHeader';
import { FadeInSlide } from '../components/Motion';

export const DigitalIdScreen: React.FC = () => {
  const { user, company } = useAuth();
  const emp = user?.employee;
  const logoUri = resolveMediaUrl(company?.logoUrl);
  const avatarUri = resolveMediaUrl(emp?.profileImageUrl);
  const fullName = emp ? `${emp.firstName} ${emp.lastName}` : user?.name || user?.email || 'Employee';

  const qrValue = JSON.stringify({
    empCode: emp?.empCode || user?.id,
    companyId: user?.companyId,
    qid: emp?.qidNumber || '',
    name: fullName,
  });

  return (
    <SafeAreaView style={styles.safe}>
      <CompanyHeader subtitle="Digital Corporate ID" />

      <View style={styles.center}>
        <FadeInSlide delay={60} distance={22}>
          <View style={[styles.idCard, SHADOWS.elevated]}>
            <View style={styles.orangeStrip} />
            <View style={styles.topBand}>
              {logoUri ? (
                <Image source={{ uri: logoUri }} style={styles.companyLogo} resizeMode="contain" />
              ) : null}
              <View style={{ flex: 1 }}>
                <Text style={styles.companyTitle} numberOfLines={1}>
                  {company?.nameEn || 'Corporate Workspace'}
                </Text>
                {company?.nameAr ? (
                  <Text style={styles.companyAr} numberOfLines={1}>
                    {company.nameAr}
                  </Text>
                ) : null}
              </View>
            </View>

            <View style={styles.profileSection}>
              {avatarUri ? (
                <Image source={{ uri: avatarUri }} style={styles.avatar} />
              ) : (
                <View style={styles.avatarFallback}>
                  <Text style={styles.avatarText}>{fullName[0]?.toUpperCase() || 'E'}</Text>
                </View>
              )}
              <Text style={styles.name}>{fullName}</Text>
              <Text style={styles.designation}>{emp?.designation || user?.role?.replace(/_/g, ' ')}</Text>
              <Text style={styles.dept}>{emp?.department || 'General'}</Text>
            </View>

            <View style={styles.metaGrid}>
              <View style={styles.metaBox}>
                <Text style={styles.metaLabel}>EMP CODE</Text>
                <Text style={styles.metaValue}>{emp?.empCode || 'ADMIN'}</Text>
              </View>
              <View style={styles.metaBox}>
                <Text style={styles.metaLabel}>QID NUMBER</Text>
                <Text style={styles.metaValue}>{emp?.qidNumber || 'N/A'}</Text>
              </View>
            </View>

            <View style={styles.qrWrap}>
              <View style={styles.qrBox}>
                <QRCode value={qrValue} size={130} backgroundColor="#FFFFFF" color="#111111" />
              </View>
              <Text style={styles.qrHint}>Scan to verify employee identity</Text>
            </View>
          </View>
        </FadeInSlide>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  center: { flex: 1, padding: 20, justifyContent: 'center' },
  idCard: {
    backgroundColor: COLORS.card,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  orangeStrip: {
    height: 5,
    backgroundColor: COLORS.orange,
  },
  topBand: {
    backgroundColor: COLORS.primaryDark,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  companyLogo: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
  },
  companyTitle: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  companyAr: { color: 'rgba(255,255,255,0.75)', fontSize: 12, marginTop: 2 },
  profileSection: { alignItems: 'center', paddingTop: 22, paddingHorizontal: 16 },
  avatar: { width: 80, height: 80, borderRadius: 40, borderWidth: 3, borderColor: COLORS.orange },
  avatarFallback: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.orangeSoft,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: COLORS.orange,
  },
  avatarText: { fontSize: 30, fontWeight: '800', color: COLORS.orange },
  name: { fontSize: 20, fontWeight: '800', color: COLORS.text, marginTop: 10 },
  designation: { fontSize: 13, fontWeight: '700', color: COLORS.orange, marginTop: 2 },
  dept: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  metaGrid: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 18,
    marginTop: 16,
  },
  metaBox: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderRadius: 14,
    padding: 11,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  metaLabel: { fontSize: 10, fontWeight: '700', color: COLORS.textMuted, letterSpacing: 0.5 },
  metaValue: { fontSize: 13, fontWeight: '700', color: COLORS.text, marginTop: 3 },
  qrWrap: { alignItems: 'center', paddingVertical: 20, gap: 10 },
  qrBox: {
    padding: 12,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  qrHint: { fontSize: 11, color: COLORS.textMuted, fontWeight: '500' },
});
