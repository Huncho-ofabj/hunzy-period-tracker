import { Feather } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { useWindowDimensions, View } from 'react-native';
import { appContentMaxWidth, wideLayoutBreakpoint } from '../../constants/theme';
import { useTheme } from '../../store/ThemeContext';

const tabIcons = {
  index: 'home',
  calendar: 'calendar',
  'self-care': 'heart',
  insights: 'bar-chart-2',
} as const;

export default function TabsLayout() {
  const { colors, typography } = useTheme();
  const { width } = useWindowDimensions();
  const tabBarStyle = {
    height: 78,
    paddingTop: 9,
    paddingBottom: 10,
    backgroundColor: colors.surface,
    borderTopColor: colors.line,
    ...(width > wideLayoutBreakpoint
      ? {
        width: '100%' as const,
        maxWidth: appContentMaxWidth,
        alignSelf: 'center' as const,
      }
      : {}),
  };
  return <Tabs screenOptions={({ route }) => ({
    headerShown: false,
    tabBarActiveTintColor: colors.plum,
    tabBarInactiveTintColor: colors.muted,
    tabBarStyle,
    tabBarLabelStyle: { ...typography.tabLabel },
    tabBarIcon: ({ color, size }) => route.name === 'log'
      ? <View style={{ width: 54, height: 54, marginTop: -25, borderRadius: 27, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.plum, borderWidth: 4, borderColor: colors.background, elevation: 8, shadowColor: colors.plum, shadowOpacity: 0.28, shadowRadius: 8, shadowOffset: { width: 0, height: 4 } }}>
        <Feather name="plus" color={colors.surface} size={28} />
      </View>
      : <Feather name={tabIcons[route.name as keyof typeof tabIcons] ?? 'circle'} color={color} size={size} />,
  })}>
    <Tabs.Screen name="index" options={{ title: 'Home' }} />
    <Tabs.Screen name="calendar" options={{ title: 'Calendar' }} />
    <Tabs.Screen name="log" options={{ title: 'Log' }} />
    <Tabs.Screen name="self-care" options={{ title: 'Self Care' }} />
    <Tabs.Screen name="insights" options={{ title: 'Insights' }} />
    <Tabs.Screen name="profile" options={{ href: null }} />
  </Tabs>;
}
