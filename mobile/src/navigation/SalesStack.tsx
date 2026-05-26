import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SalesScreen } from '../screens/sales/SalesScreen';
import { RecordSaleScreen } from '../screens/sales/RecordSaleScreen';
import { SaleDetailScreen } from '../screens/sales/SaleDetailScreen';
import { colors } from '../theme/colors';
import type { SalesStackParamList } from './types';

const Stack = createNativeStackNavigator<SalesStackParamList>();

export function SalesStack() {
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
        name="SalesList"
        component={SalesScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="RecordSale"
        component={RecordSaleScreen}
        options={{ title: 'Record sale' }}
      />
      <Stack.Screen name="SaleDetail" component={SaleDetailScreen} options={{ title: 'Sale receipt' }} />
    </Stack.Navigator>
  );
}
