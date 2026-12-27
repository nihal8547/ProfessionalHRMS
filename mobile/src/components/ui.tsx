import React from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../theme/colors';

type IconName = keyof typeof Ionicons.glyphMap;

/** Woven sadu strip, the mark of the app. */
export const Sadu: React.FC<{ height?: number }> = ({ height = 12 }) => {
  const [width, setWidth] = React.useState(0);
  const unit = height * 4;
  return (
    <View style={{ height }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)} accessible={false}>
      {width > 0 && (
        <Svg width={width} height={height}>
          {Array.from({ length: Math.ceil(width / unit) }, (_, i) => {
            const x = i * unit;
            const h = height;
            return (
              <React.Fragment key={i}>
                <Rect x={x} y={0} width={unit} height={h} fill={COLORS.deep} />
                <Path d={`M${x} ${h}L${x + h} 0L${x + 2 * h} ${h}Z`} fill={COLORS.badText} />
                <Path d={`M${x + h / 2} ${h}L${x + h} ${h / 2}L${x + 1.5 * h} ${h}Z`} fill={COLORS.sand} />
                <Path d={`M${x + 2 * h} 0L${x + 3 * h} ${h}L${x + 4 * h} 0Z`} fill={COLORS.sand} />
                <Path d={`M${x + 2.5 * h} 0L${x + 3 * h} ${h / 2}L${x + 3.5 * h} 0Z`} fill={COLORS.badText} />
              </React.Fragment>
            );
          })}
        </Svg>
      )}
    </View>
  );
};

export const Logo: React.FC = () => (
  <View style={styles.logo}>
    <Svg width={28} height={28} viewBox="0 0 26 26">
      <Path d="M0 26 13 0 26 26z" fill={COLORS.sand} />
      <Path d="M6.5 26 13 13l6.5 13z" fill={COLORS.badText} />
    </Svg>
    <Text style={styles.logoText}>Alfa HRMS</Text>
  </View>
);

/** A page with a big title that can be pulled down to refresh. */
export const Screen: React.FC<{
  title?: string;
  subtitle?: string;
  left?: React.ReactNode;
  right?: React.ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  children: React.ReactNode;
}> = ({ title, subtitle, left, right, refreshing = false, onRefresh, children }) => (
  <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
    <ScrollView
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      refreshControl={
        onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} colors={[COLORS.primary]} /> : undefined
      }
    >
      {title && (
        <View style={styles.header}>
          {left}
          <View style={styles.flex}>
            <Text style={styles.title} accessibilityRole="header">{title}</Text>
            {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
          </View>
          {right}
        </View>
      )}
      {children}
    </ScrollView>
  </SafeAreaView>
);

export const Card: React.FC<{ title?: string; children: React.ReactNode; style?: StyleProp<ViewStyle> }> = ({ title, children, style }) => (
  <View style={[styles.card, style]}>
    {title && <Text style={styles.cardTitle}>{title}</Text>}
    {children}
  </View>
);

export const SectionTitle: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <Text style={styles.sectionTitle}>{children}</Text>
);

/** Label on the left, value on the right. */
export const Row: React.FC<{ label: string; value?: React.ReactNode; last?: boolean }> = ({ label, value, last }) => (
  <View style={[styles.row, last && styles.rowLast]}>
    <Text style={styles.rowLabel}>{label}</Text>
    {typeof value === 'string' || typeof value === 'number' ? <Text style={styles.rowValue}>{value}</Text> : value}
  </View>
);

export const Button: React.FC<{
  label: string;
  onPress: () => void;
  icon?: IconName;
  variant?: 'primary' | 'outline' | 'danger';
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}> = ({ label, onPress, icon, variant = 'primary', loading, disabled, style }) => {
  const color = variant === 'primary' ? '#FFFFFF' : variant === 'danger' ? COLORS.badText : COLORS.primary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!(disabled || loading), busy: !!loading }}
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        variant === 'primary' && { backgroundColor: COLORS.primary },
        variant === 'outline' && styles.buttonOutline,
        variant === 'danger' && styles.buttonDanger,
        (pressed || disabled || loading) && { opacity: 0.7 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={color} />
      ) : (
        <>
          {icon && <Ionicons name={icon} size={19} color={color} />}
          <Text style={[styles.buttonText, { color }]}>{label}</Text>
        </>
      )}
    </Pressable>
  );
};

const STATUS: Record<string, { label: string; bg: string; text: string }> = {
  APPROVED: { label: 'Approved', bg: COLORS.soft, text: COLORS.deep },
  REJECTED: { label: 'Not approved', bg: COLORS.bad, text: COLORS.badText },
  PENDING: { label: 'Waiting', bg: COLORS.wait, text: COLORS.waitText },
};

export const StatusChip: React.FC<{ status: string }> = ({ status }) => {
  const s = STATUS[status] || STATUS.PENDING;
  return (
    <View style={[styles.chip, { backgroundColor: s.bg }]}>
      <Text style={[styles.chipText, { color: s.text }]}>{s.label}</Text>
    </View>
  );
};

export const Avatar: React.FC<{ name: string; uri?: string | null; size?: number }> = ({ name, uri, size = 52 }) => {
  const shape = { width: size, height: size, borderRadius: size * 0.26 };
  if (uri) return <Image source={{ uri }} style={shape} accessibilityLabel={name} />;
  const initials = name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  return (
    <View style={[shape, styles.avatar]}>
      <Text style={[styles.avatarText, { fontSize: size * 0.36 }]}>{initials}</Text>
    </View>
  );
};

export const Loading: React.FC = () => <ActivityIndicator color={COLORS.primary} style={{ marginVertical: 40 }} />;

/** Said when a list is empty or did not load. */
export const Message: React.FC<{ title: string; text?: string; action?: React.ReactNode }> = ({ title, text, action }) => (
  <Card style={styles.message}>
    <Text style={styles.messageTitle}>{title}</Text>
    {text ? <Text style={styles.messageText}>{text}</Text> : null}
    {action}
  </Card>
);

export const LoadFailed: React.FC<{ onRetry: () => void }> = ({ onRetry }) => (
  <Message title="This did not load" text="Check your internet and try again." action={<Button label="Try again" variant="outline" onPress={onRetry} style={{ marginTop: 12 }} />} />
);

export const Notice: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <View style={styles.notice} accessibilityRole="alert">
    <Text style={styles.noticeText}>{children}</Text>
  </View>
);

export const inputStyle = {
  minHeight: 50,
  borderWidth: 1,
  borderColor: COLORS.input,
  borderRadius: 10,
  paddingHorizontal: 14,
  backgroundColor: COLORS.card,
  color: COLORS.text,
  fontSize: 16,
} as const;

export const Label: React.FC<{ children: React.ReactNode }> = ({ children }) => <Text style={styles.label}>{children}</Text>;

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safe: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: 18, paddingBottom: 32, gap: 14 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 2 },
  title: { fontSize: 28, fontWeight: '600', color: COLORS.text },
  subtitle: { fontSize: 15, color: COLORS.textMuted, marginTop: 2 },
  logo: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logoText: { color: '#FFFFFF', fontSize: 19, fontWeight: '600' },
  card: { backgroundColor: COLORS.card, borderRadius: 16, padding: 18 },
  cardTitle: { fontSize: 18, fontWeight: '600', color: COLORS.text, marginBottom: 6 },
  sectionTitle: { fontSize: 18, fontWeight: '600', color: COLORS.text, marginTop: 8 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  rowLast: { borderBottomWidth: 0, paddingBottom: 0 },
  rowLabel: { fontSize: 15, color: COLORS.textMuted },
  rowValue: { flexShrink: 1, fontSize: 15, fontWeight: '600', color: COLORS.text, textAlign: 'right' },
  button: { minHeight: 50, borderRadius: 10, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  buttonOutline: { backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.input },
  buttonDanger: { backgroundColor: COLORS.card, borderWidth: 1, borderColor: '#DDA3B7' },
  buttonText: { fontSize: 16, fontWeight: '600' },
  chip: { borderRadius: 6, paddingHorizontal: 9, paddingVertical: 4 },
  chipText: { fontSize: 13, fontWeight: '600' },
  avatar: { backgroundColor: COLORS.lilac, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontWeight: '600', color: COLORS.lilacText },
  message: { alignItems: 'center', paddingVertical: 30 },
  messageTitle: { fontSize: 18, fontWeight: '600', color: COLORS.text, textAlign: 'center' },
  messageText: { fontSize: 15, color: COLORS.textMuted, textAlign: 'center', marginTop: 4 },
  notice: { backgroundColor: COLORS.bad, borderRadius: 10, padding: 14 },
  noticeText: { color: COLORS.badText, fontSize: 15 },
  label: { fontSize: 15, fontWeight: '600', color: COLORS.text, marginBottom: 6 },
});
