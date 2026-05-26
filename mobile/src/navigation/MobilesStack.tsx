import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { EditDeviceScreen } from '../screens/mobiles/EditDeviceScreen';
import { MobilesScreen } from '../screens/mobiles/MobilesScreen';
import { AddDeviceScreen } from '../screens/mobiles/AddDeviceScreen';
import { DeviceDetailScreen } from '../screens/mobiles/DeviceDetailScreen';
import { PtaCheckScreen } from '../screens/mobiles/PtaCheckScreen';
import { colors } from '../theme/colors';
import type { MobilesStackParamList } from './types';

const Stack = createNativeStackNavigator<MobilesStackParamList>();

export function MobilesStack() {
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
      <Stack.Screen
        name="MobilesList"
        component={MobilesScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen name="AddDevice" component={AddDeviceScreen} options={{ title: 'Add mobile' }} />
      <Stack.Screen
        name="DeviceDetail"
        component={DeviceDetailScreen}
        options={{ title: 'Mobile details' }}
      />
      <Stack.Screen name="EditDevice" component={EditDeviceScreen} options={{ title: 'Edit mobile' }} />
      <Stack.Screen
        name="PtaCheck"
        component={PtaCheckScreen}
        options={{ title: 'PTA check' }}
      />
    </Stack.Navigator>
  );
}
