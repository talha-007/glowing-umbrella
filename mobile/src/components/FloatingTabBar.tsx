import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { colors } from '../theme/colors';
import { radius, spacing } from '../theme/spacing';

const TABS: Record<string, { label: string; icon: string }> = {
  Home: { label: 'Home', icon: '⌂' },
  Mobiles: { label: 'Stock', icon: '▦' },
  Sales: { label: 'Sales', icon: '₨' },
  Settings: { label: 'More', icon: '☰' },
};

export function FloatingTabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.wrapper, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      <View style={styles.bar}>
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const tab = TABS[route.name] ?? { label: route.name, icon: '•' };

          return (
            <Pressable
              key={route.key}
              onPress={() => {
                const event = navigation.emit({
                  type: 'tabPress',
                  target: route.key,
                  canPreventDefault: true,
                });
                if (!focused && !event.defaultPrevented) {
                  navigation.navigate(route.name);
                }
              }}
              style={[styles.tab, focused && styles.tabFocused]}
            >
              <View style={[styles.iconBubble, focused && styles.iconBubbleOn]}>
                <Text style={[styles.icon, focused && styles.iconOn]}>{tab.icon}</Text>
              </View>
              <Text style={[styles.label, focused && styles.labelOn]}>{tab.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    bottom: 0,
  },
  bar: {
    flexDirection: 'row',
    backgroundColor: colors.navBg,
    borderRadius: radius.pill,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    shadowColor: colors.hero,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.14,
    shadowRadius: 20,
    elevation: 14,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
  },
  tabFocused: {},
  iconBubble: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  iconBubbleOn: { backgroundColor: colors.primarySoft },
  icon: { fontSize: 17, color: colors.textMuted },
  iconOn: { color: colors.primary },
  label: { fontSize: 10, fontWeight: '600', color: colors.textMuted },
  labelOn: { color: colors.primary, fontWeight: '700' },
});
