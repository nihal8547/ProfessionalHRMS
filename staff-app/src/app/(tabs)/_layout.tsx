import { router, Tabs } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUi } from '../../lib/prefs';
import { Icon, k, Txt } from '../../ui/kit';
import type { IconName } from '../../ui/icons';

const TABS: Record<string, [string, IconName]> = { index: ['Home', 'home'], time: ['Time', 'clock'], requests: ['Requests', 'list'], me: ['Me', 'user'] };

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <Bar {...props} />}>
      {Object.keys(TABS).map((name) => <Tabs.Screen key={name} name={name} />)}
    </Tabs>
  );
}

function Bar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const { c, t } = useUi();
  const bottom = useSafeAreaInsets().bottom;
  const tab = (index: number) => {
    const route = state.routes[index];
    const [label, icon] = TABS[route.name];
    const on = state.index === index;
    const press = () => {
      const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
      if (!on && !event.defaultPrevented) navigateToTab(route.key);
    };
    return (
      <Pressable key={route.key} role="tab" aria-selected={on} aria-label={t(label)} onPress={press} style={({ pressed }) => [{ flex: 1, minHeight: 56, alignItems: 'center', justifyContent: 'center', gap: 3 }, pressed && k.pressed]}>
        <Icon name={icon} size={24} color={on ? c.pri : c.mut} />
        <Txt size={12} weight={on ? 600 : 400} color={on ? c.pri : c.mut} lines={1}>{t(label)}</Txt>
      </Pressable>
    );
  };
  return (
    <View role="tablist" style={{ backgroundColor: c.card, borderTopWidth: 1, borderTopColor: c.line, paddingTop: 8, paddingHorizontal: 8, paddingBottom: Math.max(bottom, 10) }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', width: '100%', maxWidth: 560, alignSelf: 'center' }}>
        {tab(0)}{tab(1)}
        <Pressable role="button" aria-label={t('Scan QR')} onPress={() => router.push('/scan')} style={({ pressed }) => [{ width: 84, alignItems: 'center', gap: 2 }, pressed && { opacity: 0.85 }]}>
          <View style={{ width: 68, height: 68, marginTop: -34, borderRadius: 24, borderWidth: 6, borderColor: c.ground, backgroundColor: c.gold, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="scan" size={32} color={c.onGold} />
          </View>
          <Txt size={12} weight={600} color={c.ink} lines={1}>{t('Scan QR')}</Txt>
        </Pressable>
        {tab(2)}{tab(3)}
      </View>
    </View>
  );
}
