import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { resolveMediaUrl } from '../lib/api';
import { COLORS } from '../theme/colors';
import { fullDate } from '../lib/format';
import { Avatar, Row, Sadu, Screen } from '../components/ui';

export const DigitalIdScreen: React.FC = () => {
  const { user, company } = useAuth();
  const navigation = useNavigation();
  const emp = user?.employee;
  const logoUri = resolveMediaUrl(company?.logoUrl);
  const fullName = emp ? `${emp.firstName} ${emp.lastName}` : user?.name || user?.email || '';

  const qrValue = JSON.stringify({
    empCode: emp?.empCode || user?.id,
    companyId: user?.companyId,
    qid: emp?.qidNumber || '',
    name: fullName,
  });

  const facts: [string, string][] = [];
  if (emp?.empCode) facts.push(['Code', emp.empCode]);
  if (emp?.qidNumber) facts.push(['Qatar ID', emp.qidNumber]);
  if (emp?.joinDate) facts.push(['Joined', fullDate(emp.joinDate)]);

  return (
    <Screen
      title="ID card"
      left={
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => navigation.goBack()} style={styles.back}>
          <Ionicons name="chevron-back" size={26} color={COLORS.primary} />
        </Pressable>
      }
    >
      <View style={styles.card}>
        <View style={styles.band}>
          {logoUri ? <Image source={{ uri: logoUri }} style={styles.logo} resizeMode="contain" /> : null}
          <Text style={styles.company}>{company?.nameEn || 'Alfa HRMS'}</Text>
          {company?.nameAr ? <Text style={[styles.company, styles.arabic]}>{company.nameAr}</Text> : null}
        </View>
        <Sadu height={12} />
        <View style={styles.body}>
          <Avatar name={fullName} uri={resolveMediaUrl(emp?.profileImageUrl)} size={112} />
          <Text style={styles.name}>{fullName}</Text>
          <Text style={styles.job}>{[emp?.designation || user?.role?.replace(/_/g, ' '), emp?.department].filter(Boolean).join(', ')}</Text>
          <View style={styles.qr}>
            <QRCode value={qrValue} size={150} backgroundColor="#FFFFFF" color={COLORS.deep} />
          </View>
          <View style={styles.facts}>
            {facts.map(([label, value], i) => <Row key={label} label={label} value={value} last={i === facts.length - 1} />)}
          </View>
        </View>
      </View>
      <Text style={styles.hint}>The guard scans the code to check it is you.</Text>
    </Screen>
  );
};

const styles = StyleSheet.create({
  back: { width: 44, height: 44, marginLeft: -12, alignItems: 'center', justifyContent: 'center' },
  card: { backgroundColor: COLORS.card, borderRadius: 18, overflow: 'hidden', borderWidth: 1, borderColor: COLORS.border },
  band: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: COLORS.deep, padding: 18 },
  logo: { width: 38, height: 38, borderRadius: 8, backgroundColor: '#FFFFFF' },
  company: { flex: 1, color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
  arabic: { textAlign: 'right', writingDirection: 'rtl' },
  body: { alignItems: 'center', padding: 22 },
  name: { fontSize: 23, fontWeight: '600', color: COLORS.text, marginTop: 14, textAlign: 'center' },
  job: { fontSize: 16, color: COLORS.textMuted, marginTop: 2, textAlign: 'center' },
  qr: { marginVertical: 20 },
  facts: { alignSelf: 'stretch' },
  hint: { textAlign: 'center', fontSize: 15, color: COLORS.textMuted },
});
