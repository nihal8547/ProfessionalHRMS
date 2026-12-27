import { Platform } from 'react-native';

export const COLORS = {
  orange: '#F7931E',
  orangeDark: '#E07A0B',
  orangeSoft: 'rgba(247, 147, 30, 0.12)',
  primaryDark: '#1F1F1F',
  background: '#F4F5F7',
  card: '#FFFFFF',
  text: '#111111',
  textMuted: '#6B7280',
  border: '#EEEEEE',
  emerald: '#10B981',
  emeraldSoft: 'rgba(16, 185, 129, 0.12)',
  rose: '#EF4444',
  roseSoft: 'rgba(239, 68, 68, 0.12)',
  blue: '#3B82F6',
  blueSoft: 'rgba(59, 130, 246, 0.12)',
  indigo: '#4F46E5',
  indigoSoft: 'rgba(79, 70, 229, 0.12)',
  amber: '#F59E0B',
  amberSoft: 'rgba(245, 158, 11, 0.12)',
};

export const SHADOWS = {
  card: Platform.select({
    ios: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.05,
      shadowRadius: 12,
    },
    android: {
      elevation: 2,
    },
    default: {},
  }),
  elevated: Platform.select({
    ios: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.1,
      shadowRadius: 20,
    },
    android: {
      elevation: 6,
    },
    default: {},
  }),
  orangeGlow: Platform.select({
    ios: {
      shadowColor: '#F7931E',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.28,
      shadowRadius: 14,
    },
    android: {
      elevation: 5,
    },
    default: {},
  }),
};
