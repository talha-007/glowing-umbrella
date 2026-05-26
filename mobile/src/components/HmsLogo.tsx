import { Image, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { colors } from '../theme/colors';

type Props = {
  size?: number;
  showTagline?: boolean;
  light?: boolean;
  style?: ViewStyle;
};

export function HmsLogo({ size = 48, showTagline = false, light, style }: Props) {
  return (
    <View style={[styles.row, style]}>
      <Image
        source={require('../../assets/icon.png')}
        style={{ width: size, height: size, borderRadius: size * 0.22 }}
        accessibilityLabel="HMS"
      />
      <View>
        <Text style={[styles.name, { fontSize: size * 0.42 }, light && styles.nameLight]}>
          HMS
        </Text>
        {showTagline ? (
          <Text style={[styles.tagline, light && styles.taglineLight]}>
            Handset Management
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  name: { fontWeight: '800', color: colors.text, letterSpacing: 1 },
  nameLight: { color: colors.heroText },
  tagline: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  taglineLight: { color: '#94a3b8' },
});
