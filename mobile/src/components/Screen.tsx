import {
  ScrollView,
  StyleSheet,
  View,
  type ScrollViewProps,
  type ViewProps,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme/colors';

const TAB_BAR_SPACE = 100;

type Props = ViewProps & {
  scroll?: boolean;
  padded?: boolean;
  refreshControl?: ScrollViewProps['refreshControl'];
};

export function Screen({
  scroll,
  padded = true,
  children,
  style,
  refreshControl,
  ...rest
}: Props) {
  const insets = useSafeAreaInsets();
  const paddingTop = insets.top + (padded ? 12 : 0);
  const paddingBottom = TAB_BAR_SPACE + insets.bottom;

  if (scroll) {
    return (
      <ScrollView
        style={[styles.root, style]}
        contentContainerStyle={{
          paddingTop,
          paddingBottom,
          paddingHorizontal: padded ? 16 : 0,
        }}
        keyboardShouldPersistTaps="handled"
        refreshControl={refreshControl}
        {...rest}
      >
        {children}
      </ScrollView>
    );
  }

  return (
    <View
      style={[
        styles.root,
        { paddingTop, paddingBottom, paddingHorizontal: padded ? 16 : 0 },
        style,
      ]}
      {...rest}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
});
