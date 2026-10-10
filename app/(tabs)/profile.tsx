import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Pressable, Text, TextInput, View } from 'react-native';
import { BottomSheet } from '../../components/BottomSheet';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Header } from '../../components/Header';
import { Screen } from '../../components/Screen';
import { SectionHeader } from '../../components/SectionHeader';
import { Toggle } from '../../components/Toggle';
import { colors, radius, spacing, typography } from '../../constants/theme';
import { useApp } from '../../store/AppContext';
import { AppSettings } from '../../types';

export default function ProfileScreen() {
  const router = useRouter();
  const { data, updateSettings, updateCycleSettings, reset } = useApp();
  const [editing, setEditing] = useState(false);
  const [cycleLength, setCycleLength] = useState(String(data.profile?.cycleLength ?? 28));
  const [periodLength, setPeriodLength] = useState(String(data.profile?.periodLength ?? 5));
  const [saving, setSaving] = useState(false);
  const settings = data.settings;

  const setPreference = async (patch: Partial<AppSettings>) => {
    try {
      await updateSettings(patch);
    } catch {
      Alert.alert('Could not update setting', 'Please try again.');
    }
  };

  const saveCycle = async () => {
    const cycle = Number(cycleLength);
    const period = Number(periodLength);
    if (!Number.isInteger(cycle) || cycle < 21 || cycle > 45 || !Number.isInteger(period) || period < 2 || period > 10) {
      Alert.alert('Check your settings', 'Cycle length must be 21–45 days and period length 2–10 days.');
      return;
    }
    setSaving(true);
    try {
      await updateCycleSettings({ cycleLength: cycle, periodLength: period });
      setEditing(false);
    } catch {
      Alert.alert('Could not save settings', 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const confirmReset = () => Alert.alert('Clear your local data?', 'This removes your cycle settings, period history, daily logs and preferences from this device. This cannot be undone.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Clear data', style: 'destructive', onPress: () => { void reset().then(() => router.replace('/(onboarding)')).catch(() => Alert.alert('Could not clear data', 'Please try again.')); } },
  ]);

  return <Screen>
    <Header title="Your space" subtitle="Profile & settings" />
    <Card style={{ padding: spacing.lg, flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.blush }}>
      <View style={{ width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface }}><Feather name="user" size={23} color={colors.plum} /></View>
      <View style={{ flex: 1 }}>
        <Text style={typography.heading}>Your cycle profile</Text>
        <Text style={{ ...typography.small, color: colors.muted }}>{data.profile ? `${data.profile.cycleLength}-day cycle · ${data.profile.periodLength}-day period` : 'Set up your cycle'}</Text>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Edit cycle settings" onPress={() => { setCycleLength(String(data.profile?.cycleLength ?? 28)); setPeriodLength(String(data.profile?.periodLength ?? 5)); setEditing(true); }} hitSlop={10}><Feather name="edit-2" size={18} color={colors.plum} /></Pressable>
    </Card>

    <SectionHeader title="Preferences" />
    <Card>
      <Toggle title="Cycle reminders" description="Optional reminder preference · delivery coming soon" value={settings.notifications && settings.cycleReminders} onValueChange={(value) => void setPreference({ cycleReminders: value, notifications: value || settings.notifications })} />
      <Divider />
      <Toggle title="Notification preference" description="Choose whether you’d like future reminders" value={settings.notifications} onValueChange={(value) => void setPreference({ notifications: value, cycleReminders: value && settings.cycleReminders })} />
    </Card>

    <SectionHeader title="Appearance" />
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <Feather name="sun" size={19} color={colors.plum} />
        <View style={{ flex: 1 }}>
          <Text style={typography.label}>Light · Calm contrast</Text>
          <Text style={{ ...typography.caption, marginTop: 3 }}>A warm, easy-to-read look designed for everyday check-ins.</Text>
        </View>
      </View>
    </Card>

    <SectionHeader title="Privacy & data" />
    <Card>
      <SettingsRow icon="shield" title="Your data stays here" detail="Cycle details are stored locally on this device." />
      <Divider />
      <Pressable accessibilityRole="button" onPress={confirmReset} style={{ minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <Feather name="trash-2" size={18} color={colors.danger} />
        <View style={{ flex: 1 }}><Text style={{ ...typography.label, color: colors.danger }}>Reset local data</Text><Text style={typography.caption}>Clear logs and start again</Text></View>
        <Feather name="chevron-right" size={18} color={colors.muted} />
      </Pressable>
    </Card>

    <SectionHeader title="About Luma" />
    <Card style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md }}>
      <Feather name="heart" size={18} color={colors.rose} />
      <Text style={{ ...typography.small, color: colors.muted, flex: 1 }}>Luma is a personal cycle journal, not a medical device. Its simple estimates are for reflection and should not be used as contraception or medical advice.</Text>
    </Card>
    <View style={{ alignItems: 'center', paddingVertical: spacing.lg }}><Text style={{ ...typography.caption, color: colors.muted }}>Luma · made for your own rhythm</Text></View>

    <BottomSheet visible={editing} title="Cycle settings" onClose={() => setEditing(false)}>
      <Text style={{ ...typography.label, marginBottom: spacing.xs }}>Typical cycle length (21–45 days)</Text>
      <TextInput value={cycleLength} onChangeText={setCycleLength} keyboardType="number-pad" accessibilityLabel="Typical cycle length in days" style={inputStyle} />
      <Text style={{ ...typography.label, marginTop: spacing.md, marginBottom: spacing.xs }}>Typical period length (2–10 days)</Text>
      <TextInput value={periodLength} onChangeText={setPeriodLength} keyboardType="number-pad" accessibilityLabel="Typical period length in days" style={inputStyle} />
      <Button title="Save changes" onPress={() => void saveCycle()} loading={saving} style={{ marginTop: spacing.lg }} />
    </BottomSheet>
  </Screen>;
}

function SettingsRow({ icon, title, detail }: { icon: keyof typeof Feather.glyphMap; title: string; detail: string }) {
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xs }}>
    <Feather name={icon} size={18} color={colors.plum} />
    <View style={{ flex: 1 }}><Text style={typography.label}>{title}</Text><Text style={typography.caption}>{detail}</Text></View>
  </View>;
}

function Divider() {
  return <View style={{ height: 1, backgroundColor: colors.line }} />;
}

const inputStyle = { ...typography.body, minHeight: 52, paddingHorizontal: spacing.md, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, backgroundColor: colors.surface };
