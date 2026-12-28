import { router } from 'expo-router';
import { NavigationBar } from 'expo-navigation-bar';
import { StatusBar } from 'expo-status-bar';
import { ReactNode, useCallback, useState } from 'react';
import { ActivityIndicator, Image, KeyboardAvoidingView, Platform, Pressable, RefreshControl, ScrollView, StyleProp, StyleSheet, Text, TextInput, TextInputProps, TextStyle, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, G, Path, Pattern, Rect, SvgXml } from 'react-native-svg';
import { ApiError, fileUrl } from '../lib/api';
import { useUi } from '../lib/prefs';
import { ICONS, IconName } from './icons';
import { FONT } from './theme';

export const Icon = ({ name, size = 22, color }: { name: IconName; size?: number; color?: string }) => {
  const { c } = useUi();
  return (
    <View aria-hidden importantForAccessibility="no" style={{ width: size, height: size }}>
      <SvgXml
        width={size} height={size}
        xml={`<svg viewBox="0 0 24 24" fill="none" stroke="${color || c.ink}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`}
      />
    </View>
  );
};

type TxtProps = { children: ReactNode; size?: number; weight?: 400 | 500 | 600; color?: string; mut?: boolean; style?: StyleProp<TextStyle>; lines?: number; heading?: boolean; center?: boolean };
export const Txt = ({ children, size = 15, weight = 400, color, mut, style, lines, heading, center }: TxtProps) => {
  const { c } = useUi();
  return (
    <Text
      role={heading ? 'heading' : undefined}
      numberOfLines={lines}
      style={[{ fontFamily: FONT[weight], fontSize: size, lineHeight: Math.round(size * (size > 26 ? 1.2 : 1.42)), color: color || (mut ? c.mut : c.ink) }, center && { textAlign: 'center' }, style]}
    >
      {children}
    </Text>
  );
};

/** A large figure with small units, such as "31h 18m" or "14 days". */
export const Big = ({ children, size = 34, color }: { children: string; size?: number; color?: string }) => (
  <Txt size={size} weight={600} color={color} style={{ letterSpacing: -0.4 }}>
    {children.split(/(\d[\d.,:]*)/).filter(Boolean).map((part, i) => (/\d/.test(part)
      ? <Text key={i}>{part}</Text>
      : <Text key={i} style={{ fontSize: size * 0.55, fontFamily: FONT[500] }}>{part}</Text>))}
  </Txt>
);

const shadow: ViewStyle = Platform.select<ViewStyle>({
  android: { elevation: 1 },
  default: { boxShadow: '0 8px 24px rgba(11,59,63,0.06)' }
})!;

export const Card = ({ children, style, pad = 18, gap = 14, color }: { children: ReactNode; style?: StyleProp<ViewStyle>; pad?: number; gap?: number; color?: string }) => {
  const { c } = useUi();
  return <View style={[{ backgroundColor: color || c.card, borderRadius: 20, padding: pad, gap }, !color && shadow, style]}>{children}</View>;
};
/** A card that holds list rows. */
export const Rows = ({ children }: { children: ReactNode }) => <Card pad={0} gap={0} style={{ paddingHorizontal: 18, paddingVertical: 4 }}>{children}</Card>;

export const Title = ({ children, right }: { children: string; right?: ReactNode }) => (
  <View style={k.between}>
    <Txt heading size={18} weight={600} style={{ flexShrink: 1 }}>{children}</Txt>
    {right}
  </View>
);
export const TextLink = ({ children, onPress, color }: { children: string; onPress: () => void; color?: string }) => {
  const { c } = useUi();
  return (
    <Pressable role="link" onPress={onPress} hitSlop={12} style={({ pressed }) => pressed && k.pressed}>
      <Txt size={14} weight={500} color={color || c.pri}>{children}</Txt>
    </Pressable>
  );
};

export const Square = ({ icon, bg, fg, size = 44 }: { icon: IconName; bg?: string; fg?: string; size?: number }) => {
  const { c } = useUi();
  return (
    <View style={{ width: size, height: size, borderRadius: size > 50 ? 20 : 14, backgroundColor: bg || c.soft, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={icon} size={Math.round(size * 0.5)} color={fg || c.onSoft} />
    </View>
  );
};
export const DateBox = ({ top, bottom, bg, fg }: { top: string; bottom: string | number; bg?: string; fg?: string }) => {
  const { c } = useUi();
  return (
    <View style={{ width: 52, minHeight: 56, borderRadius: 14, backgroundColor: bg || c.soft, alignItems: 'center', justifyContent: 'center' }}>
      <Txt size={12} weight={500} color={fg || c.onSoft}>{top}</Txt>
      <Txt size={20} weight={600} color={fg || c.onSoft} style={{ lineHeight: 24 }}>{bottom}</Txt>
    </View>
  );
};

type ItemProps = { lead?: ReactNode; title: string; sub?: string; right?: ReactNode; onPress?: () => void; last?: boolean; arrow?: boolean; bold?: boolean };
export const Item = ({ lead, title, sub, right, onPress, last, arrow = Boolean(onPress), bold }: ItemProps) => {
  const { c } = useUi();
  const body = (
    <>
      {lead}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Txt size={16} weight={bold ? 600 : 500}>{title}</Txt>
        {sub ? <Txt size={14} mut>{sub}</Txt> : null}
      </View>
      {right}
      {arrow && <Icon name="right" size={20} color={c.mut} />}
    </>
  );
  const box: ViewStyle = { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, minHeight: 56, borderBottomWidth: last ? 0 : 1, borderBottomColor: c.line };
  return onPress ? <Pressable role="button" onPress={onPress} style={({ pressed }) => [box, pressed && k.pressed]}>{body}</Pressable> : <View style={box}>{body}</View>;
};

export type Tone = 'ok' | 'wait' | 'bad' | 'neutral';
export const useTone = (tone: Tone) => {
  const { c } = useUi();
  return { ok: [c.soft, c.onSoft], wait: [c.wait, c.onWait], bad: [c.bad, c.onBad], neutral: [c.neutral, c.onNeutral] }[tone];
};
export const Chip = ({ children, tone = 'neutral' }: { children: string; tone?: Tone }) => {
  const [bg, fg] = useTone(tone);
  return <View style={{ backgroundColor: bg, borderRadius: 7, paddingHorizontal: 10, paddingVertical: 4 }}><Txt size={13} weight={500} color={fg}>{children}</Txt></View>;
};
export const Notice = ({ children, tone = 'neutral', icon = 'alert', title }: { children?: string; tone?: Tone; icon?: IconName; title?: string }) => {
  const [bg, fg] = useTone(tone);
  return (
    <View role={tone === 'bad' ? 'alert' : undefined} style={{ backgroundColor: bg, borderRadius: 18, padding: 14, flexDirection: 'row', gap: 12, alignItems: 'center' }}>
      <Icon name={icon} color={fg} />
      <View style={{ flex: 1 }}>
        {title ? <Txt size={16} weight={600} color={fg}>{title}</Txt> : null}
        {children ? <Txt size={14} color={fg}>{children}</Txt> : null}
      </View>
    </View>
  );
};

export const Facts = ({ rows }: { rows: [string, ReactNode][] }) => {
  const { c } = useUi();
  return (
    <Card pad={0} gap={0} style={{ paddingHorizontal: 18, paddingVertical: 4 }}>
      {rows.map(([label, value], i) => (
        <View key={label} style={[k.between, { paddingVertical: 12, gap: 16, borderBottomWidth: i === rows.length - 1 ? 0 : 1, borderBottomColor: c.line }]}>
          <Txt mut style={{ flexShrink: 0, maxWidth: '55%' }}>{label}</Txt>
          {typeof value === 'string' ? <Txt weight={500} style={{ flex: 1, textAlign: 'right' }}>{value}</Txt> : value}
        </View>
      ))}
    </Card>
  );
};

type BtnProps = { children: string; onPress: () => void; kind?: 'pri' | 'sec' | 'bad' | 'gold'; icon?: IconName; busy?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle> };
export const Btn = ({ children, onPress, kind = 'pri', icon, busy, disabled, style }: BtnProps) => {
  const { c } = useUi();
  const [bg, fg, line] = {
    pri: [c.pri, c.onPri, c.pri], sec: [c.card, c.pri, c.fieldLine], bad: [c.card, c.onBad, c.onBad], gold: [c.gold, c.onGold, c.gold]
  }[kind];
  return (
    <Pressable
      role="button" onPress={onPress} disabled={disabled || busy} aria-busy={busy} aria-disabled={disabled || busy}
      style={({ pressed }) => [k.btn, { backgroundColor: bg, borderColor: line, opacity: disabled ? 0.5 : pressed ? 0.8 : 1 }, style]}
    >
      {busy ? <ActivityIndicator color={fg} /> : icon && <Icon name={icon} color={fg} />}
      <Txt size={16} weight={kind === 'gold' ? 600 : 500} color={fg} center style={{ flexShrink: 1 }}>{children}</Txt>
    </Pressable>
  );
};
export const IconBtn = ({ icon, label, onPress, color, bg, disabled }: { icon: IconName; label: string; onPress: () => void; color?: string; bg?: string; disabled?: boolean }) => (
  <Pressable
    role="button" aria-label={label} onPress={onPress} disabled={disabled} hitSlop={4}
    style={({ pressed }) => [{ width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: bg, opacity: disabled ? 0.3 : 1 }, pressed && k.pressed]}
  >
    <Icon name={icon} size={24} color={color} />
  </Pressable>
);

export const Labeled = ({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) => (
  <View style={{ gap: 8 }}>
    <Txt size={14} weight={500}>{label}</Txt>
    {children}
    {hint ? <Txt size={13} mut>{hint}</Txt> : null}
  </View>
);
export const useFieldStyle = (): TextStyle => {
  const { c } = useUi();
  return {
    minHeight: 54, borderWidth: 1, borderColor: c.fieldLine, borderRadius: 16, backgroundColor: c.field, color: c.ink, paddingHorizontal: 16,
    fontFamily: FONT[400], fontSize: 16
  };
};
export const Field = ({ label, hint, secret, style, ...input }: { label: string; hint?: string; secret?: boolean } & TextInputProps) => {
  const { c, t } = useUi();
  const [show, setShow] = useState(false);
  const box = useFieldStyle();
  return (
    <Labeled label={label} hint={hint}>
      <View>
        <TextInput
          aria-label={label} placeholderTextColor={c.mut} cursorColor={c.pri} secureTextEntry={secret && !show}
          {...input}
          style={[box, input.multiline && { minHeight: 96, paddingTop: 14, textAlignVertical: 'top' }, secret && { paddingRight: 56 }, style]}
        />
        {secret && <View style={{ position: 'absolute', right: 6, top: 5 }}><IconBtn icon="eye" label={t(show ? 'Hide password' : 'Show password')} onPress={() => setShow(!show)} color={c.mut} /></View>}
      </View>
    </Labeled>
  );
};

export function Pick<V extends string | number>({ label, options, value, onChange }: { label: string; options: { value: V; label: string }[]; value: V; onChange: (value: V) => void }) {
  const { c } = useUi();
  return (
    <Labeled label={label}>
      <View role="radiogroup" aria-label={label} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {options.map((o) => {
          const on = o.value === value;
          return (
            <Pressable
              key={o.value} role="radio" aria-checked={on} onPress={() => onChange(o.value)}
              style={{ minHeight: 46, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 14, borderWidth: 1, borderColor: on ? c.pri : c.fieldLine, backgroundColor: on ? c.pri : c.field }}
            >
              <Txt weight={500} color={on ? c.onPri : c.ink}>{o.label}</Txt>
            </Pressable>
          );
        })}
      </View>
    </Labeled>
  );
}

export const Avatar = ({ name, photo, size = 44 }: { name: string; photo?: string | null; size?: number }) => {
  const { c } = useUi();
  const box = { width: size, height: size, borderRadius: Math.round(size * 0.3), backgroundColor: c.pale };
  if (photo) return <Image source={{ uri: fileUrl(photo) }} style={box} accessibilityLabel={name} />;
  const letters = name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  return <View aria-hidden style={[box, { alignItems: 'center', justifyContent: 'center' }]}><Txt size={Math.round(size * 0.36)} weight={500} color={c.deep}>{letters}</Txt></View>;
};

/** The Sadu weave strip, the same as in the HRMS. */
export const Sadu = ({ height = 10 }: { height?: number }) => (
  <Svg width="100%" height={height} aria-hidden>
    <Defs>
      <Pattern id="sadu" width={height * 4} height={height} patternUnits="userSpaceOnUse">
        <G scale={height / 10}>
          <Rect width="40" height="10" fill="#0B3B3F" />
          <Path d="M0 10 10 0 20 10z" fill="#96173F" /><Path d="M5 10 10 5 15 10z" fill="#F2E3BE" />
          <Path d="M20 0 30 10 40 0z" fill="#F2E3BE" /><Path d="M25 0 30 5 35 0z" fill="#96173F" />
        </G>
      </Pattern>
    </Defs>
    <Rect width="100%" height={height} fill="url(#sadu)" />
  </Svg>
);

export const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

type ScreenProps = { title?: string; back?: boolean; right?: ReactNode; children: ReactNode; gap?: number; onRefresh?: () => Promise<unknown>; dark?: boolean; head?: ReactNode; foot?: ReactNode; bar?: 'light' | 'dark' };
/** A page: header, scrolling body, pull to load again, and an optional button kept at the bottom. */
export const Screen = ({ title, back, right, children, gap = 16, onRefresh, dark, head, foot, bar }: ScreenProps) => {
  const { c, t, dark: night } = useUi();
  const space = useSafeAreaInsets();
  const [pulling, setPulling] = useState(false);
  const pull = useCallback(async () => {
    setPulling(true);
    try {
      await onRefresh?.();
    } finally {
      setPulling(false);
    }
  }, [onRefresh]);
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: dark ? c.deep : c.ground }}>
      <StatusBar style={bar || (dark || head || night ? 'light' : 'dark')} />
      <NavigationBar style={dark || night ? 'light' : 'dark'} />
      {title !== undefined && (
        <View style={{ paddingTop: space.top + 10, paddingBottom: 12, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', gap: 4, width: '100%', maxWidth: 640, alignSelf: 'center' }}>
          {back && <View style={{ marginLeft: -12 }}><IconBtn icon="left" label={t('Back')} onPress={goBack} color={dark ? c.white : c.ink} /></View>}
          <Txt heading size={back ? 24 : 30} weight={600} color={dark ? c.white : undefined} style={{ flex: 1 }}>{title}</Txt>
          {right}
        </View>
      )}
      <ScrollView
        keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1 }}
        refreshControl={onRefresh ? <RefreshControl refreshing={pulling} onRefresh={pull} tintColor={c.bar} /> : undefined}
      >
        {head}
        <View style={{ paddingHorizontal: 20, paddingTop: head ? 20 : 4, paddingBottom: (foot ? 24 : space.bottom + 32), gap, width: '100%', maxWidth: 640, alignSelf: 'center', flexGrow: 1 }}>{children}</View>
      </ScrollView>
      {foot && <View style={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: space.bottom + 14, gap: 10, width: '100%', maxWidth: 640, alignSelf: 'center' }}>{foot}</View>}
    </KeyboardAvoidingView>
  );
};

/** Shows the wait, or why a page did not load, until there is something to show. */
export const Loading = ({ error, retry, light }: { error?: unknown; retry?: () => void; light?: boolean }) => {
  const { c, t } = useUi();
  if (!error) return <View style={{ paddingVertical: 80, alignItems: 'center' }}><ActivityIndicator size="large" color={light ? c.white : c.bar} aria-label={t('Loading')} /></View>;
  const offline = error instanceof ApiError && error.offline;
  return (
    <Card style={{ alignItems: 'center', paddingVertical: 32 }}>
      <Square icon={offline ? 'wifi' : 'alert'} bg={c.wait} fg={c.onWait} size={60} />
      <Txt size={18} weight={600} center>{t(offline ? 'No internet' : 'This page did not load')}</Txt>
      <Txt mut center>{t(errorText(error))}</Txt>
      {retry && <Btn onPress={retry} kind="sec" style={{ alignSelf: 'stretch' }}>{t('Try again')}</Btn>}
    </Card>
  );
};
export const errorText = (error: unknown) => (error instanceof ApiError ? error.message : 'That did not work. Try again.');
export const Empty = ({ icon, title, children }: { icon: IconName; title: string; children?: string }) => (
  <Card style={{ alignItems: 'center', paddingVertical: 28, gap: 8 }}>
    <Square icon={icon} size={56} />
    <Txt size={16} weight={600} center style={{ marginTop: 6 }}>{title}</Txt>
    {children ? <Txt size={14} mut center>{children}</Txt> : null}
  </Card>
);

export const k = StyleSheet.create({
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  pressed: { opacity: 0.6 },
  btn: { minHeight: 54, borderRadius: 16, borderWidth: 1, paddingHorizontal: 18, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }
});
