import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SettingsScreen } from '../screens/settings/SettingsScreen';
import { EditShopScreen } from '../screens/settings/EditShopScreen';
import { PartiesScreen } from '../screens/settings/PartiesScreen';
import { colors } from '../theme/colors';
import type { SettingsStackParamList } from './types';

const Stack = createNativeStackNavigator<SettingsStackParamList>();

export function SettingsStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.primary,
        headerTitleStyle: { fontWeight: '700', color: colors.text },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: colors.bg },
      }}
    >
      <Stack.Screen name="SettingsHome" component={SettingsScreen} options={{ headerShown: false }} />
      <Stack.Screen name="EditShop" component={EditShopScreen} options={{ title: 'Edit shop' }} />
      <Stack.Screen name="Parties" component={PartiesScreen} options={{ title: 'Contacts' }} />
    </Stack.Navigator>
  );
}
