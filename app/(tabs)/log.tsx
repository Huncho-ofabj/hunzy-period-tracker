import { Feather } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, Pressable, Text, TextInput, View } from 'react-native';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Header } from '../../components/Header';
import { Screen } from '../../components/Screen';
import { SectionHeader } from '../../components/SectionHeader';
import { colors, radius, spacing, typography } from '../../constants/theme';
import { useApp } from '../../store/AppContext';
import { DailyLog, FlowLevel, Mood, Symptom } from '../../types';
import { addDays, dateFromKey, dateLabel, formatDateInput } from '../../utils/dates';

const flows: FlowLevel[] = ['spotting', 'light', 'medium', 'heavy'];
const moods: { key: Mood; label: string; icon: string }[] = [
  { key: 'calm', label: 'Calm', icon: '☁' }, { key: 'happy', label: 'Good', icon: '☀' },
  { key: 'low', label: 'Low', icon: '☂' }, { key: 'anxious', label: 'Anxious', icon: '〰' },
  { key: 'irritable', label: 'Irritable', icon: '◌' }, { key: 'energized', label: 'Energized', icon: '✦' },
];
const symptomList: { key: Symptom; label: string }[] = [
  { key: 'cramps', label: 'Cramps' }, { key: 'headache', label: 'Headache' }, { key: 'bloating', label: 'Bloating' },
  { key: 'fatigue', label: 'Fatigue' }, { key: 'tenderness', label: 'Tenderness' }, { key: 'acne', label: 'Acne' }, { key: 'backache', label: 'Backache' },
];

export default function LogScreen() {
  const params = useLocalSearchParams<{ date?: string }>();
  const { data, saveLog } = useApp();
  const [date, setDate] = useState(params.date ?? formatDateInput(new Date()));
  const [period, setPeriod] = useState(false);
  const [flow, setFlow] = useState<FlowLevel | undefined>();
  const [cramps, setCramps] = useState(0);
  const [mood, setMood] = useState<Mood | undefined>();
  const [symptoms, setSymptoms] = useState<Symptom[]>([]);
  const [sleep, setSleep] = useState('');
  const [exercise, setExercise] = useState(false);
  const [sex, setSex] = useState(false);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setDate(params.date ?? formatDateInput(new Date()));
  }, [params.date]);
  useEffect(() => {
    const existing = data.logs[date];
    setPeriod(existing?.period ?? false);
    setFlow(existing?.flow);
    setCramps(existing?.cramps ?? 0);
    setMood(existing?.mood);
    setSymptoms(existing?.symptoms ?? []);
    setSleep(existing?.sleepHours === undefined ? '' : String(existing.sleepHours));
    setExercise(existing?.exercise ?? false);
    setSex(existing?.sex ?? false);
    setNotes(existing?.notes ?? '');
    setSaved(false);
  }, [date]);

  const toggleSymptom = (item: Symptom) => setSymptoms((current) => current.includes(item) ? current.filter((symptom) => symptom !== item) : [...current, item]);
  const save = async () => {
    const sleepValue = sleep.trim() ? Number(sleep) : undefined;
    if (sleepValue !== undefined && (!Number.isFinite(sleepValue) || sleepValue < 0 || sleepValue > 24)) {
      Alert.alert('Check sleep hours', 'Enter a number from 0 to 24.');
      return;
    }
    setSaving(true);
    try {
      const log: Omit<DailyLog, 'updatedAt'> = { date, period, flow: period ? flow : undefined, cramps, mood, symptoms, sleepHours: sleepValue, exercise, sex, notes: notes.trim() };
      await saveLog(log);
      setSaved(true);
    } catch {
      Alert.alert('Could not save your log', 'Please try again. Your changes have not been saved.');
    } finally {
      setSaving(false);
    }
  };
  const selectedDate = dateFromKey(date);

  return <Screen>
    <Header title="Daily check-in" subtitle="Take a moment for yourself" />
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Previous day" onPress={() => setDate(formatDateInput(addDays(selectedDate, -1)))} hitSlop={10}><Feather name="chevron-left" size={22} color={colors.plum} /></Pressable>
      <Text style={typography.heading}>{dateLabel(selectedDate, { weekday: 'long', month: 'long', day: 'numeric' })}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Next day" onPress={() => setDate(formatDateInput(addDays(selectedDate, 1)))} hitSlop={10}><Feather name="chevron-right" size={22} color={colors.plum} /></Pressable>
    </View>

    <Card>
      <SectionHeader title="Period" />
      <ChoicePill label={period ? 'Period logged' : 'No period today'} selected={period} onPress={() => setPeriod(!period)} />
      {period && <View style={{ marginTop: spacing.md }}>
        <Text style={{ ...typography.label, marginBottom: spacing.sm }}>Flow</Text>
        <View style={{ flexDirection: 'row', gap: spacing.xs }}>{flows.map((item) => <ChoicePill key={item} label={item} selected={flow === item} onPress={() => setFlow(item)} style={{ flex: 1 }} />)}</View>
      </View>}
      <SectionHeader title="Cramps" detail={['None', 'Mild', 'Moderate', 'Strong'][cramps]} />
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>{[0, 1, 2, 3].map((value) => <Pressable key={value} accessibilityRole="radio" accessibilityState={{ selected: cramps === value }} accessibilityLabel={`${['No', 'Mild', 'Moderate', 'Strong'][value]} cramps`} onPress={() => setCramps(value)} style={{ flex: 1, height: 44, borderRadius: radius.pill, backgroundColor: cramps === value ? colors.plum : colors.background, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: cramps === value ? colors.surface : colors.muted }}>{value === 0 ? '—' : '●'.repeat(value)}</Text></Pressable>)}</View>
    </Card>

    <SectionHeader title="How are you feeling?" />
    <Card style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: spacing.sm }}>
      {moods.map((item) => <Pressable key={item.key} accessibilityRole="radio" accessibilityState={{ selected: mood === item.key }} onPress={() => setMood(mood === item.key ? undefined : item.key)} style={{ width: '31%', minHeight: 78, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md, backgroundColor: mood === item.key ? colors.blush : colors.background, borderWidth: 1, borderColor: mood === item.key ? colors.rose : colors.line, gap: 4 }}>
        <Text style={{ fontSize: 22 }}>{item.icon}</Text><Text style={typography.caption}>{item.label}</Text>
      </Pressable>)}
    </Card>

    <SectionHeader title="Symptoms" detail="Choose any that apply" />
    <Card style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
      {symptomList.map((item) => <ChoicePill key={item.key} label={item.label} selected={symptoms.includes(item.key)} onPress={() => toggleSymptom(item.key)} />)}
    </Card>

    <SectionHeader title="A few more details" />
    <Card>
      <Text style={{ ...typography.label, marginBottom: spacing.xs }}>Sleep (hours)</Text>
      <TextInput value={sleep} onChangeText={setSleep} keyboardType="decimal-pad" placeholder="For example, 7.5" placeholderTextColor={colors.muted} accessibilityLabel="Sleep hours" style={fieldStyle} />
      <View style={dividerStyle} />
      <ChoicePill label="I moved my body today" selected={exercise} onPress={() => setExercise(!exercise)} style={{ marginBottom: spacing.sm }} />
      <ChoicePill label="Sexual activity" selected={sex} onPress={() => setSex(!sex)} />
      <Text style={{ ...typography.caption, marginTop: spacing.xs }}>This stays private on your device.</Text>
    </Card>

    <SectionHeader title="Notes" detail="Only for you" />
    <TextInput value={notes} onChangeText={setNotes} multiline placeholder="Anything else you’d like to remember?" placeholderTextColor={colors.muted} accessibilityLabel="Personal notes" style={[fieldStyle, { minHeight: 110, textAlignVertical: 'top' }]} />
    <Button title={saving ? 'Saving…' : 'Save check-in'} onPress={() => void save()} loading={saving} icon={saved ? 'check' : 'save'} />
    {saved && <Text accessibilityRole="alert" style={{ ...typography.small, color: colors.sageDark, textAlign: 'center', marginTop: spacing.sm }}>Your check-in is saved on this device.</Text>}
  </Screen>;
}

function ChoicePill({ label, selected, onPress, style }: { label: string; selected: boolean; onPress: () => void; style?: object }) {
  return <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: selected }} onPress={onPress} style={({ pressed }) => [{
    minHeight: 42, borderRadius: radius.pill, paddingHorizontal: spacing.md, justifyContent: 'center', alignItems: 'center',
    backgroundColor: selected ? colors.blush : colors.background, borderWidth: 1, borderColor: selected ? colors.rose : colors.line, opacity: pressed ? 0.75 : 1,
  }, style]}>
    <Text style={{ ...typography.small, fontSize: 14, color: selected ? colors.plumDark : colors.ink }}>{label}</Text>
  </Pressable>;
}

const fieldStyle = { ...typography.body, minHeight: 50, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, backgroundColor: colors.surface };
const dividerStyle = { height: 1, backgroundColor: colors.line, marginVertical: spacing.md };
