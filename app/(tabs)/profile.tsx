import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, Platform, Pressable, Text, TextInput, View } from 'react-native';
import { BottomSheet } from '../../components/BottomSheet';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Header } from '../../components/Header';
import { Screen } from '../../components/Screen';
import { SectionHeader } from '../../components/SectionHeader';
import { Toggle } from '../../components/Toggle';
import { radius, spacing } from '../../constants/theme';
import { useApp } from '../../store/AppContext';
import { AppSettings } from '../../types';
import { requestNotificationPermission } from '../../services/notifications';
import { isValidReminderTime } from '../../services/notificationPlan';
import { useTheme } from '../../store/ThemeContext';

export default function ProfileScreen() {
  const router = useRouter();
  const { data, reminderPermissionGranted, reminderSyncError, updateSettings, updateCycleSettings, reset } = useApp();
  const { colors, typography } = useTheme();
  const [editing, setEditing] = useState(false);
  const [cycleLength, setCycleLength] = useState(String(data.profile?.cycleLength ?? 28));
  const [periodLength, setPeriodLength] = useState(String(data.profile?.periodLength ?? 5));
  const [reminderTime, setReminderTime] = useState(data.settings.reminderTime ?? '09:00');
  const [dailyReminderTime, setDailyReminderTime] = useState(data.settings.dailyReminderTime ?? '20:00');
  const [loveNoteTime, setLoveNoteTime] = useState(data.settings.loveNoteTime ?? '20:00');
  const [nickname, setNickname] = useState(data.settings.nickname ?? '');
  const [loveNotesText, setLoveNotesText] = useState((data.settings.loveNotes ?? []).join('\n'));
  const [saving, setSaving] = useState(false);
  const settings = data.settings;
  const inputStyle = { ...typography.body, minHeight: 52, paddingHorizontal: spacing.md, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, backgroundColor: colors.elevated };

  useEffect(() => {
    setReminderTime(settings.reminderTime ?? '09:00');
    setDailyReminderTime(settings.dailyReminderTime ?? '20:00');
    setLoveNoteTime(settings.loveNoteTime ?? '20:00');
    setNickname(settings.nickname ?? '');
    setLoveNotesText((settings.loveNotes ?? []).join('\n'));
  }, [settings.reminderTime, settings.dailyReminderTime, settings.loveNoteTime, settings.nickname, settings.loveNotes]);

  const setPreference = async (patch: Partial<AppSettings>) => {
    try {
      await updateSettings(patch);
    } catch {
      Alert.alert('Could not update setting', 'Please try again.');
    }
  };

  const toggleReminder = async (kind: 'period' | 'daily', enabled: boolean) => {
    try {
      if (enabled && !await requestNotificationPermission()) {
        Alert.alert(
          'Notifications are off',
          'HUNZY cannot schedule reminders without notification permission. You can enable notifications for HUNZY in your device settings, then try again.',
        );
        return;
      }
      const otherEnabled = kind === 'period'
        ? settings.dailyWellbeingReminders === true || settings.loveNoteNotifications === true
        : settings.cycleReminders || settings.loveNoteNotifications === true;
      const field = kind === 'period' ? 'cycleReminders' : 'dailyWellbeingReminders';
      await updateSettings({
        [field]: enabled,
        notifications: enabled || otherEnabled,
      });
    } catch (error) {
      console.error('Unable to update reminder preference', error);
      Alert.alert('Could not update reminder', 'Please try again.');
    }
  };

  const toggleLoveNoteReminder = async (enabled: boolean) => {
    try {
      if (enabled && !settings.loveNotes?.some((note) => note.trim())) {
        Alert.alert('Add a love note first', 'Write and save at least one note in Your nickname and love notes before turning on this reminder.');
        return;
      }
      if (enabled && !await requestNotificationPermission()) {
        Alert.alert(
          'Notifications are off',
          'HUNZY cannot schedule this reminder without notification permission. You can enable notifications in your device settings, then try again.',
        );
        return;
      }
      await updateSettings({
        loveNoteNotifications: enabled,
        notifications: enabled || settings.cycleReminders || settings.dailyWellbeingReminders === true,
      });
    } catch (error) {
      console.error('Unable to update love note reminder preference', error);
      Alert.alert('Could not update reminder', 'Please try again.');
    }
  };

  const saveReminderTime = async (field: 'reminderTime' | 'dailyReminderTime' | 'loveNoteTime', value: string) => {
    if (!isValidReminderTime(value)) {
      Alert.alert('Check the time', 'Enter a time in 24-hour format, such as 09:30.');
      return;
    }
    await setPreference({ [field]: value });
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
      <Toggle
        title="Estimated period reminder"
        description="A reminder before your next estimated period. Dates are not guarantees."
        value={settings.notifications && settings.cycleReminders}
        onValueChange={(value) => void toggleReminder('period', value)}
      />
      <Divider />
      <View style={{ paddingVertical: spacing.md, gap: spacing.sm }}>
        <Text style={typography.label}>Remind me</Text>
        <TextInput
          value={reminderTime}
          onChangeText={setReminderTime}
          onEndEditing={() => void saveReminderTime('reminderTime', reminderTime)}
          keyboardType="numbers-and-punctuation"
          accessibilityLabel="Period reminder time in 24-hour format"
          placeholder="09:00"
          style={inputStyle}
        />
        <Text style={typography.caption}>24-hour time · sent {settings.periodReminderLeadDays ?? 2} days before the estimate</Text>
        <View accessibilityRole="radiogroup" accessibilityLabel="Period reminder lead time" style={{ flexDirection: 'row', gap: spacing.xs }}>
          {[1, 2, 3, 5].map((days) => {
            const selected = (settings.periodReminderLeadDays ?? 2) === days;
            return <Pressable
              key={days}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              accessibilityLabel={`${days} ${days === 1 ? 'day' : 'days'} before`}
              onPress={() => void setPreference({ periodReminderLeadDays: days })}
              style={{ paddingVertical: spacing.sm, paddingHorizontal: spacing.md, borderRadius: radius.md, backgroundColor: selected ? colors.plum : colors.background }}
            >
              <Text style={{ ...typography.small, color: selected ? colors.surface : colors.ink }}>{days}d</Text>
            </Pressable>;
          })}
        </View>
      </View>
      <Divider />
      <Toggle
        title="Daily wellbeing check-in"
        description="An optional nudge to record how you are feeling."
        value={settings.notifications && settings.dailyWellbeingReminders === true}
        onValueChange={(value) => void toggleReminder('daily', value)}
      />
      <TextInput
        value={dailyReminderTime}
        onChangeText={setDailyReminderTime}
        onEndEditing={() => void saveReminderTime('dailyReminderTime', dailyReminderTime)}
        keyboardType="numbers-and-punctuation"
        accessibilityLabel="Daily check-in reminder time in 24-hour format"
        placeholder="20:00"
        style={[inputStyle, { marginBottom: spacing.md }]}
      />
      <Divider />
      <Toggle
        title="Daily love note"
        description="A private note from your saved list. Notification text never includes cycle details."
        value={settings.notifications && settings.loveNoteNotifications === true}
        onValueChange={(value) => void toggleLoveNoteReminder(value)}
      />
      <TextInput
        value={loveNoteTime}
        onChangeText={setLoveNoteTime}
        onEndEditing={() => void saveReminderTime('loveNoteTime', loveNoteTime)}
        keyboardType="numbers-and-punctuation"
        accessibilityLabel="Daily love note reminder time in 24-hour format"
        placeholder="20:00"
        style={[inputStyle, { marginBottom: spacing.md }]}
      />
      {reminderPermissionGranted === false && (settings.cycleReminders || settings.dailyWellbeingReminders || settings.loveNoteNotifications) && (
        <Text accessibilityRole="alert" style={{ ...typography.caption, color: colors.danger, paddingBottom: spacing.md }}>
          {Platform.OS === 'web' ? 'Local reminders are available in the mobile app, not the web version.' : 'Notifications are not permitted. Enable them in your device settings to receive reminders.'}
        </Text>
      )}
      {reminderSyncError && <Text accessibilityRole="alert" style={{ ...typography.caption, color: colors.danger, paddingBottom: spacing.md }}>{reminderSyncError}</Text>}
      <Text style={{ ...typography.caption, paddingBottom: spacing.md }}>Delivery time can vary because of device power and notification settings. Calendar estimates are approximate and cannot confirm ovulation or prevent pregnancy.</Text>
    </Card>

    <SectionHeader title="Your nickname" />
    <Card>
      <Text style={{ ...typography.caption, marginBottom: spacing.sm }}>Choose the name HUNZY uses for you.</Text>
      <TextInput
        value={nickname}
        onChangeText={setNickname}
        maxLength={30}
        placeholder="Nickname"
        placeholderTextColor={colors.muted}
        accessibilityLabel="Nickname"
        style={[inputStyle, { marginBottom: spacing.md }]}
      />
      <Text style={{ ...typography.label, marginBottom: spacing.xs }}>Love notes</Text>
      <TextInput
        value={loveNotesText}
        onChangeText={setLoveNotesText}
        multiline
        maxLength={1000}
        placeholder="Add one note per line"
        placeholderTextColor={colors.muted}
        accessibilityLabel="Editable love notes"
        style={[inputStyle, { minHeight: 96, textAlignVertical: 'top', marginBottom: spacing.md }]}
      />
      <Button
        title="Save personal touches"
        onPress={() => void setPreference({
          nickname: nickname.trim(),
          loveNotes: loveNotesText.split('\n').map((note) => note.trim()).filter(Boolean),
        })}
      />
    </Card>

    <SectionHeader title="Appearance" />
    <Card>
      <Text style={{ ...typography.caption, marginBottom: spacing.sm }}>Choose how HUNZY looks on this device.</Text>
      <View accessibilityRole="radiogroup" accessibilityLabel="Color theme" style={{ gap: spacing.xs }}>
        {([
          ['light', 'Light'],
          ['dark', 'Dark'],
          ['system', 'System Default'],
        ] as const).map(([value, label]) => {
          const selected = (settings.appearance ?? 'system') === value;
          return <Pressable
            key={value}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            onPress={() => void setPreference({ appearance: value })}
            style={{ minHeight: 48, paddingHorizontal: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: selected ? colors.plum : colors.line, backgroundColor: selected ? colors.plum : colors.elevated, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
          >
            <Text style={{ ...typography.label, color: selected ? colors.surface : colors.ink }}>{label}</Text>
            {selected && <Feather name="check" size={18} color={colors.surface} />}
          </Pressable>;
        })}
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

    <SectionHeader title="About HUNZY" />
    <Card style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md }}>
      <Feather name="heart" size={18} color={colors.rose} />
      <Text style={{ ...typography.small, color: colors.muted, flex: 1 }}>HUNZY is a personal cycle journal, not a medical device. Its simple estimates are for reflection and should not be used as contraception or medical advice.</Text>
    </Card>
    <View style={{ alignItems: 'center', paddingVertical: spacing.lg }}><Text style={{ ...typography.caption, color: colors.muted }}>HUNZY · made for your own rhythm</Text></View>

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
  const { colors, typography } = useTheme();
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xs }}>
    <Feather name={icon} size={18} color={colors.plum} />
    <View style={{ flex: 1 }}><Text style={typography.label}>{title}</Text><Text style={typography.caption}>{detail}</Text></View>
  </View>;
}

function Divider() {
  const { colors } = useTheme();
  return <View style={{ height: 1, backgroundColor: colors.line }} />;
}
