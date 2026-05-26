import { Image, StyleSheet, View } from 'react-native';
import { colors } from '../theme/colors';

/** Matches native splash (app.json) for a seamless handoff after Expo Go / dev load. */
export function BootScreen() {
  return (
    <View style={styles.root}>
      <Image
        source={require('../../assets/splash-icon.png')}
        style={styles.logo}
        accessibilityLabel="HMS"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.bg,
  },
  logo: {
    width: 220,
    height: 220,
    resizeMode: 'contain',
  },
});
