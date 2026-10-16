import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { useApp } from '../store/AppContext';
import { useTheme } from '../store/ThemeContext';

export default function IndexRoute() {
  const { ready, data } = useApp();
  const { colors } = useTheme();

  if (!ready) {
    return <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}><ActivityIndicator color={colors.plum} /></View>;
  }
  return <Redirect href={data.onboarded ? '/(tabs)' : '/(onboarding)'} />;
}
