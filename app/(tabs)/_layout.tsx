import { Feather } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { useTheme } from '../../store/ThemeContext';

const tabIcons = {
  index: 'home',
  calendar: 'calendar',
  log: 'plus-circle',
  insights: 'bar-chart-2',
  profile: 'user',
} as const;

export default function TabsLayout() {
  const { colors, typography } = useTheme();
  return <Tabs screenOptions={({ route }) => ({
    headerShown: false,
    tabBarActiveTintColor: colors.plum,
    tabBarInactiveTintColor: colors.muted,
    tabBarStyle: { height: 76, paddingTop: 9, paddingBottom: 10, backgroundColor: colors.surface, borderTopColor: colors.line },
    tabBarLabelStyle: { ...typography.tabLabel },
    tabBarIcon: ({ color, size }) => <Feather name={tabIcons[route.name as keyof typeof tabIcons] ?? 'circle'} color={color} size={size} />,
  })}>
    <Tabs.Screen name="index" options={{ title: 'Home' }} />
    <Tabs.Screen name="calendar" options={{ title: 'Calendar' }} />
    <Tabs.Screen name="log" options={{ title: 'Log' }} />
    <Tabs.Screen name="insights" options={{ title: 'Insights' }} />
    <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
  </Tabs>;
}
