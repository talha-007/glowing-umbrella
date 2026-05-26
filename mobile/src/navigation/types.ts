import type { NavigatorScreenParams } from '@react-navigation/native';

export type AuthStackParamList = {
  Login: undefined;
  SignUp: undefined;
  CheckEmail: { email: string };
};

export type MobilesStackParamList = {
  MobilesList: undefined;
  AddDevice: undefined;
  DeviceDetail: { deviceId: string };
  EditDevice: { deviceId: string };
  PtaCheck: { imei: string; deviceId: string };
};

export type SalesStackParamList = {
  SalesList: undefined;
  RecordSale: { deviceId?: string } | undefined;
  SaleDetail: { saleId: string };
};

export type SettingsStackParamList = {
  SettingsHome: undefined;
  EditShop: undefined;
  Parties: undefined;
};

export type MainTabParamList = {
  Home: undefined;
  Mobiles: NavigatorScreenParams<MobilesStackParamList>;
  Sales: NavigatorScreenParams<SalesStackParamList>;
  Settings: NavigatorScreenParams<SettingsStackParamList>;
};

export type RootStackParamList = {
  Auth: NavigatorScreenParams<AuthStackParamList>;
  Onboarding: undefined;
  Main: NavigatorScreenParams<MainTabParamList>;
};
