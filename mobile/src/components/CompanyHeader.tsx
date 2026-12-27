import React from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { resolveMediaUrl } from '../lib/api';
import { COLORS } from '../theme/colors';

interface Props {
  subtitle?: string;
  rightSlot?: React.ReactNode;
}

export const CompanyHeader: React.FC<Props> = ({ subtitle, rightSlot }) => {
  const { company, user } = useAuth();
  const logoUri = resolveMediaUrl(company?.logoUrl);
  const companyName = company?.nameEn || (user?.isSuperAdmin ? 'Alfa HRMS Platform' : 'Corporate Workspace');
  const initials = companyName
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  return (
    <View style={styles.container}>
      <View style={styles.left}>
        {logoUri ? (
          <Image source={{ uri: logoUri }} style={styles.logo} resizeMode="contain" />
        ) : (
          <View style={styles.logoFallback}>
            <Text style={styles.logoFallbackText}>{initials || 'AH'}</Text>
          </View>
        )}
        <View style={styles.titleWrap}>
          <Text style={styles.companyName} numberOfLines={1}>
            {companyName}
          </Text>
          {subtitle ? (
            <Text style={styles.subtitle} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : company?.nameAr ? (
            <Text style={styles.subtitle} numberOfLines={1}>
              {company.nameAr}
            </Text>
          ) : (
            <Text style={styles.subtitle} numberOfLines={1}>
              {user?.role?.replace(/_/g, ' ')}
            </Text>
          )}
        </View>
      </View>
      {rightSlot && <View style={styles.right}>{rightSlot}</View>}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    backgroundColor: COLORS.card,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  logo: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  logoFallback: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: COLORS.orangeSoft,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(247, 147, 30, 0.25)',
  },
  logoFallbackText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.orange,
  },
  titleWrap: {
    flex: 1,
  },
  companyName: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  right: {
    marginLeft: 10,
  },
});
