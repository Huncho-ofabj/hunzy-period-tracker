import { Feather } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, Pressable, Text, TextInput, View } from 'react-native';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Header } from '../../components/Header';
import { Screen } from '../../components/Screen';
import { SectionHeader } from '../../components/SectionHeader';
import { PressableScale } from '../../components/PressableScale';
import { radius, spacing } from '../../constants/theme';
import { useApp } from '../../store/AppContext';
import { useTheme } from '../../store/ThemeContext';
import type { DailyLog, FlowLevel, Mood, Symptom, SymptomEntry } from '../../types';
import { addDays, dateFromKey, dateLabel, formatDateInput } from '../../utils/dates';
import { MOOD_CATALOGUE, SYMPTOM_CATALOGUE } from '../../services/dailyLogs';

const flows: FlowLevel[] = ['spotting', 'light', 'medium', 'heavy', 'extreme'];
const severityLabels = ['Very mild', 'Mild', 'Moderate', 'Strong', 'Very strong'];
const moodIcons: Record<Mood, keyof typeof Feather.glyphMap> = {
  happy: 'sun',
  calm: 'cloud',
  neutral: 'circle',
  sad: 'cloud-rain',
  anxious: 'activity',
  irritable: 'alert-circle',
  low: 'battery',
  energized: 'zap',
  hopeful: 'sunrise',
  overwhelmed: 'wind',
  content: 'smile',
  lonely: 'user',
  frustrated: 'alert-triangle',
  grateful: 'heart',
  restless: 'activity',
};
const symptomIcons: Record<Symptom, keyof typeof Feather.glyphMap> = {
  cramps: 'activity',
  headache: 'thermometer',
  migraine: 'activity',
  dizziness: 'wind',
  bloating: 'circle',
  fatigue: 'battery',
  acne: 'sun',
  tenderness: 'heart',
  nausea: 'wind',
  backache: 'activity',
  appetite: 'coffee',
  discharge: 'droplet',
  other: 'more-horizontal',
};

export default function LogScreen() {
  const params = useLocalSearchParams<{ date?: string }>();
  const { data, saveLog, deleteLog } = useApp();
  const { colors, typography } = useTheme();
  const fieldStyle = { ...typography.body, minHeight: 50, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, backgroundColor: colors.surface };
  const dividerStyle = { height: 1, backgroundColor: colors.line, marginVertical: spacing.md };
  const [date, setDate] = useState(params.date ?? formatDateInput(new Date()));
  const [period, setPeriod] = useState(false);
  const [flow, setFlow] = useState<FlowLevel | undefined>();
  const [cramps, setCramps] = useState(0);
  const [mood, setMood] = useState<Mood | undefined>();
  const [symptoms, setSymptoms] = useState<Symptom[]>([]);
  const [symptomsRecorded, setSymptomsRecorded] = useState(false);
  const [symptomEntries, setSymptomEntries] = useState<SymptomEntry[]>([]);
  const [otherDescription, setOtherDescription] = useState('');
  const [energy, setEnergy] = useState<number | undefined>();
  const [sleepQuality, setSleepQuality] = useState<number | undefined>();
  const [sleep, setSleep] = useState('');
  const [exercise, setExercise] = useState(false);
  const [sex, setSex] = useState(false);
  const [waterCups, setWaterCups] = useState('');
  const [weight, setWeight] = useState('');
  const [weightUnit, setWeightUnit] = useState<'kg' | 'lb'>('kg');
  const [temperature, setTemperature] = useState('');
  const [temperatureUnit, setTemperatureUnit] = useState<'c' | 'f'>('c');
  const [medicine, setMedicine] = useState('');
  const [ovulationTest, setOvulationTest] = useState<DailyLog['ovulationTest']>();
  const [breastSelfExam, setBreastSelfExam] = useState(false);
  const [breastChanges, setBreastChanges] = useState<boolean | undefined>();
  const [protectionUsed, setProtectionUsed] = useState<boolean | undefined>();
  const [orgasm, setOrgasm] = useState<boolean | undefined>();
  const [sexCount, setSexCount] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const today = formatDateInput(new Date());
  const isFutureDate = date > today;
  const selectedDate = dateFromKey(date);
  const weekStart = addDays(selectedDate, -((selectedDate.getDay() + 6) % 7));
  const weekDates = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));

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
    setSymptomsRecorded(existing?.symptomsRecorded ?? Boolean(existing?.symptoms?.length));
    setSymptomEntries(existing?.symptomEntries ?? []);
    setOtherDescription(existing?.symptomEntries?.find((entry) => entry.symptomId === 'other')?.otherDescription ?? '');
    setEnergy(existing?.energy);
    setSleepQuality(existing?.sleepQuality);
    setSleep(existing?.sleepHours === undefined ? '' : String(existing.sleepHours));
    setExercise(existing?.exercise ?? false);
    setSex(existing?.sex ?? false);
    setWaterCups(existing?.waterCups === undefined ? '' : String(existing.waterCups));
    setWeight(existing?.weight === undefined ? '' : String(existing.weight));
    setWeightUnit(existing?.weightUnit ?? 'kg');
    setTemperature(existing?.temperature === undefined ? '' : String(existing.temperature));
    setTemperatureUnit(existing?.temperatureUnit ?? 'c');
    setMedicine(existing?.medicine ?? '');
    setOvulationTest(existing?.ovulationTest);
    setBreastSelfExam(existing?.breastSelfExam ?? false);
    setBreastChanges(existing?.breastChanges);
    setProtectionUsed(existing?.protectionUsed);
    setOrgasm(existing?.orgasm);
    setSexCount(existing?.sexCount === undefined ? '' : String(existing.sexCount));
    setNotes(existing?.notes ?? '');
    setSaved(false);
  }, [date]);

  const toggleSymptom = (item: Symptom) => {
    const selected = symptoms.includes(item);
    setSymptoms((current) => selected ? current.filter((symptom) => symptom !== item) : [...current, item]);
    setSymptomEntries((current) => selected
      ? current.filter((entry) => entry.symptomId !== item)
      : [...current, { symptomId: item }]);
    setSymptomsRecorded(true);
    setSaved(false);
  };
  const setSymptomSeverity = (symptomId: Symptom, severity: number | undefined) => {
    setSymptomEntries((current) => current.map((entry) => {
      if (entry.symptomId !== symptomId) return entry;
      const { severity: _oldSeverity, ...withoutSeverity } = entry;
      return severity === undefined ? withoutSeverity : { ...entry, severity };
    }));
    setSaved(false);
  };
  const markNoSymptoms = () => {
    setSymptoms([]);
    setSymptomEntries([]);
    setOtherDescription('');
    setSymptomsRecorded(true);
    setSaved(false);
  };
  const toggleSexTracking = () => {
    const next = !sex;
    setSex(next);
    if (!next) {
      setProtectionUsed(undefined);
      setOrgasm(undefined);
      setSexCount('');
    }
    setSaved(false);
  };
  const changeWeightUnit = (unit: 'kg' | 'lb') => {
    if (unit !== weightUnit && weight.trim()) {
      const value = Number(weight);
      if (Number.isFinite(value)) {
        setWeight((unit === 'lb' ? value * 2.20462 : value / 2.20462).toFixed(1));
      }
    }
    setWeightUnit(unit);
    setSaved(false);
  };
  const changeTemperatureUnit = (unit: 'c' | 'f') => {
    if (unit !== temperatureUnit && temperature.trim()) {
      const value = Number(temperature);
      if (Number.isFinite(value)) {
        setTemperature((unit === 'f' ? value * 9 / 5 + 32 : (value - 32) * 5 / 9).toFixed(1));
      }
    }
    setTemperatureUnit(unit);
    setSaved(false);
  };
  const deleteSavedLog = () => Alert.alert(
    'Delete this check-in?',
    period
      ? 'This removes all check-in details for this date, including its period entry. This cannot be undone.'
      : 'This removes all check-in details for this date. This cannot be undone.',
    [
      { text: 'Keep check-in', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          void deleteLog(date).then(() => {
            setPeriod(false);
            setFlow(undefined);
            setCramps(0);
            setMood(undefined);
            setSymptoms([]);
            setSymptomsRecorded(false);
            setSymptomEntries([]);
            setOtherDescription('');
            setEnergy(undefined);
            setSleepQuality(undefined);
            setSleep('');
            setExercise(false);
            setSex(false);
            setWaterCups('');
            setWeight('');
            setWeightUnit('kg');
            setTemperature('');
            setTemperatureUnit('c');
            setMedicine('');
            setOvulationTest(undefined);
            setBreastSelfExam(false);
            setBreastChanges(undefined);
            setProtectionUsed(undefined);
            setOrgasm(undefined);
            setSexCount('');
            setNotes('');
            setSaved(false);
            Alert.alert('Check-in deleted', 'The saved check-in for this date was removed.');
          }).catch(() => {
            Alert.alert('Could not delete check-in', 'Please try again. Your saved record has not been deleted.');
          });
        },
      },
    ],
  );
  const save = async () => {
    const sleepValue = sleep.trim() ? Number(sleep) : undefined;
    if (sleepValue !== undefined && (!Number.isFinite(sleepValue) || sleepValue < 0 || sleepValue > 24)) {
      Alert.alert('Check sleep hours', 'Enter a number from 0 to 24.');
      return;
    }
    setSaving(true);
    try {
      const entries = symptomEntries.map((entry) => entry.symptomId === 'other'
        ? { ...entry, ...(otherDescription.trim() ? { otherDescription: otherDescription.trim() } : {}) }
        : entry);
      const log: Omit<DailyLog, 'updatedAt' | 'id' | 'createdAt'> = {
        date,
        period,
        flow: period ? flow : undefined,
        cramps,
        mood,
        symptoms,
        symptomsRecorded,
        symptomEntries: entries,
        energy,
        sleepQuality,
        sleepHours: sleepValue,
        exercise,
        sex,
        waterCups: waterCups.trim() ? Number(waterCups) : undefined,
        weight: weight.trim() ? Number(weight) : undefined,
        weightUnit,
        temperature: temperature.trim() ? Number(temperature) : undefined,
        temperatureUnit,
        medicine: medicine.trim() || undefined,
        ovulationTest,
        breastSelfExam: breastSelfExam ? true : undefined,
        breastChanges: breastSelfExam ? breastChanges : undefined,
        protectionUsed: sex ? protectionUsed : undefined,
        orgasm: sex ? orgasm : undefined,
        sexCount: sex && sexCount.trim() ? Number(sexCount) : undefined,
        notes: notes.trim(),
      };
      await saveLog(log);
      setSaved(true);
    } catch (error) {
      Alert.alert(
        'Could not save your log',
        error instanceof Error ? error.message : 'Please try again. Your changes have not been saved.',
      );
    } finally {
      setSaving(false);
    }
  };
  return <Screen>
    <Header title="Daily check-in" subtitle="Take a moment for yourself" />
    <SectionHeader title="This week" />
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.md }}>
      {weekDates.map((day) => {
        const key = formatDateInput(day);
        const active = date === key;
        const future = key > today;
        return <PressableScale
          key={key}
          accessibilityRole="button"
          accessibilityLabel={dateLabel(day, { weekday: 'long', month: 'long', day: 'numeric' })}
          accessibilityState={{ selected: active, disabled: future }}
          disabled={future}
          onPress={() => setDate(key)}
          style={{ width: '13.5%', minHeight: 62, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md, backgroundColor: active ? colors.plum : colors.surface, borderWidth: 1, borderColor: active ? colors.plum : colors.line, opacity: future ? 0.4 : 1 }}
        >
          <Text style={{ ...typography.caption, color: active ? colors.surface : colors.muted }}>{dateLabel(day, { weekday: 'short' }).slice(0, 1)}</Text>
          <Text style={{ ...typography.label, color: active ? colors.surface : colors.ink }}>{day.getDate()}</Text>
          {data.logs[key] && <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: active ? colors.surface : colors.rose }} />}
        </PressableScale>;
      })}
    </View>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Previous day" onPress={() => setDate(formatDateInput(addDays(selectedDate, -1)))} hitSlop={10}><Feather name="chevron-left" size={22} color={colors.plum} /></Pressable>
      <Text style={typography.heading}>{dateLabel(selectedDate, { weekday: 'long', month: 'long', day: 'numeric' })}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Next day" accessibilityState={{ disabled: date >= today }} disabled={date >= today} onPress={() => setDate(formatDateInput(addDays(selectedDate, 1)))} hitSlop={10}><Feather name="chevron-right" size={22} color={date >= today ? colors.line : colors.plum} /></Pressable>
    </View>

    <Card>
      <SectionHeader title="Period" />
      <ChoicePill label={period ? 'Period logged' : 'No period today'} selected={period} onPress={() => { setPeriod(!period); setSaved(false); }} />
      {period && <View style={{ marginTop: spacing.md }}>
        <Text style={{ ...typography.label, marginBottom: spacing.sm }}>Flow</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>{flows.map((item) => <ChoicePill key={item} label={item} selected={flow === item} onPress={() => { setFlow(item); setSaved(false); }} style={{ flexGrow: 1, flexBasis: '28%' }} />)}</View>
      </View>}
      <SectionHeader title="Cramps" detail={['None', 'Mild', 'Moderate', 'Strong'][cramps]} />
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>{[0, 1, 2, 3].map((value) => <Pressable key={value} accessibilityRole="radio" accessibilityState={{ selected: cramps === value }} accessibilityLabel={`${['No', 'Mild', 'Moderate', 'Strong'][value]} cramps`} onPress={() => { setCramps(value); setSaved(false); }} style={{ flex: 1, height: 44, borderRadius: radius.pill, backgroundColor: cramps === value ? colors.plum : colors.background, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: cramps === value ? colors.surface : colors.muted }}>{value === 0 ? '—' : '●'.repeat(value)}</Text></Pressable>)}</View>
    </Card>

    <SectionHeader title="How are you feeling?" />
    <Card style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: spacing.sm }}>
      {MOOD_CATALOGUE.map((item) => <PressableScale key={item.id} accessibilityRole="radio" accessibilityLabel={item.label} accessibilityState={{ selected: mood === item.id }} onPress={() => { setMood(mood === item.id ? undefined : item.id); setSaved(false); }} style={{ width: '23%', minHeight: 68, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md, backgroundColor: mood === item.id ? colors.blush : colors.background, borderWidth: 1, borderColor: mood === item.id ? colors.rose : colors.line, gap: 4 }}>
        <Feather name={moodIcons[item.id]} size={20} color={mood === item.id ? colors.plum : colors.muted} /><Text style={typography.caption}>{item.label}</Text>
      </PressableScale>)}
    </Card>

    <SectionHeader title="Symptoms" detail="Optional · select any" />
    <Card>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {SYMPTOM_CATALOGUE.map((item) => <ChoicePill key={item.id} icon={symptomIcons[item.id]} label={item.label} selected={symptoms.includes(item.id)} onPress={() => toggleSymptom(item.id)} />)}
      </View>
      {SYMPTOM_CATALOGUE.filter((item) => symptoms.includes(item.id)).map((item) => {
        const entry = symptomEntries.find((current) => current.symptomId === item.id);
        return <View key={item.id} style={{ marginTop: spacing.md }}>
          <RatingRow
            label={`${item.label} severity${entry?.severity && severityLabels[entry.severity - 1] ? ` · ${severityLabels[entry.severity - 1]}` : ' · not rated'}`}
            value={entry?.severity}
            onChange={(value) => setSymptomSeverity(item.id, value)}
            accessibilityPrefix={`${item.label} severity`}
          />
          {item.id === 'other' && <TextInput
            value={otherDescription}
            onChangeText={(value) => { setOtherDescription(value); setSaved(false); }}
            maxLength={100}
            placeholder="Describe this symptom (required)"
            placeholderTextColor={colors.muted}
            accessibilityLabel="Describe other symptom"
            style={[fieldStyle, { marginTop: spacing.sm }]}
          />}
        </View>;
      })}
      {symptoms.length === 0 && <View style={{ marginTop: spacing.md, gap: spacing.xs }}>
        <ChoicePill
          label={symptomsRecorded ? 'No symptoms to record ✓' : 'Mark no symptoms today'}
          selected={symptomsRecorded}
          onPress={markNoSymptoms}
        />
        {symptomsRecorded && <Pressable accessibilityRole="button" onPress={() => { setSymptomsRecorded(false); setSaved(false); }} style={{ minHeight: 44, justifyContent: 'center' }}>
          <Text style={{ ...typography.caption, color: colors.plum }}>Leave symptoms unrecorded instead</Text>
        </Pressable>}
      </View>}
      <Text style={{ ...typography.caption, marginTop: spacing.md }}>
        If symptoms are severe or sudden, seek urgent medical care. For persistent concerns, speak with a healthcare professional.
      </Text>
    </Card>

    <SectionHeader title="Energy & rest" detail="Optional" />
    <Card>
      <RatingRow label={`Energy${energy ? ` · ${energy} of 5` : ''}`} value={energy} onChange={(value) => { setEnergy(value); setSaved(false); }} accessibilityPrefix="Energy" />
      <RatingRow label={`Sleep quality${sleepQuality ? ` · ${sleepQuality} of 5` : ''}`} value={sleepQuality} onChange={(value) => { setSleepQuality(value); setSaved(false); }} accessibilityPrefix="Sleep quality" />
      <Text style={{ ...typography.label, marginTop: spacing.md, marginBottom: spacing.xs }}>Sleep (hours)</Text>
      <TextInput value={sleep} onChangeText={(value) => { setSleep(value); setSaved(false); }} keyboardType="decimal-pad" placeholder="For example, 7.5" placeholderTextColor={colors.muted} accessibilityLabel="Sleep hours" style={fieldStyle} />
      <View style={dividerStyle} />
      <ChoicePill label="I moved my body today" selected={exercise} onPress={() => { setExercise(!exercise); setSaved(false); }} style={{ marginBottom: spacing.sm }} />
      <ChoicePill label="Sexual activity" selected={sex} onPress={toggleSexTracking} />
      {sex && <View style={{ marginTop: spacing.md }}>
        <Text style={{ ...typography.label, marginBottom: spacing.sm }}>Optional sex life details · private</Text>
        <Text style={{ ...typography.caption, marginBottom: spacing.xs }}>Protection used?</Text>
        <View style={{ flexDirection: 'row', gap: spacing.xs }}>
          <ChoicePill label="Yes" selected={protectionUsed === true} onPress={() => { setProtectionUsed(protectionUsed === true ? undefined : true); setSaved(false); }} />
          <ChoicePill label="No" selected={protectionUsed === false} onPress={() => { setProtectionUsed(protectionUsed === false ? undefined : false); setSaved(false); }} />
        </View>
        <Text style={{ ...typography.caption, marginTop: spacing.md, marginBottom: spacing.xs }}>Orgasm?</Text>
        <View style={{ flexDirection: 'row', gap: spacing.xs }}>
          <ChoicePill label="Yes" selected={orgasm === true} onPress={() => { setOrgasm(orgasm === true ? undefined : true); setSaved(false); }} />
          <ChoicePill label="No" selected={orgasm === false} onPress={() => { setOrgasm(orgasm === false ? undefined : false); setSaved(false); }} />
        </View>
        <Text style={{ ...typography.label, marginTop: spacing.md, marginBottom: spacing.xs }}>Number of times (optional)</Text>
        <TextInput value={sexCount} onChangeText={(value) => { setSexCount(value); setSaved(false); }} keyboardType="number-pad" maxLength={2} placeholder="Count" placeholderTextColor={colors.muted} accessibilityLabel="Sexual activity count" style={fieldStyle} />
        <Text style={{ ...typography.caption, marginTop: spacing.xs }}>These details stay private on this device.</Text>
      </View>}
    </Card>

    <SectionHeader title="Body & health trackers" detail="All optional" />
    <Card>
      <Text style={{ ...typography.label, marginBottom: spacing.xs }}>Water (glasses)</Text>
      <TextInput value={waterCups} onChangeText={(value) => { setWaterCups(value); setSaved(false); }} keyboardType="number-pad" maxLength={2} placeholder="Number of glasses" placeholderTextColor={colors.muted} accessibilityLabel="Water in glasses" style={fieldStyle} />

      <Text style={{ ...typography.label, marginTop: spacing.md, marginBottom: spacing.xs }}>Weight</Text>
      <View style={{ flexDirection: 'row', gap: spacing.xs, marginBottom: spacing.xs }}>
        {(['kg', 'lb'] as const).map((unit) => <ChoicePill key={unit} label={unit} selected={weightUnit === unit} onPress={() => changeWeightUnit(unit)} />)}
      </View>
      <TextInput value={weight} onChangeText={(value) => { setWeight(value); setSaved(false); }} keyboardType="decimal-pad" placeholder={`Weight (${weightUnit})`} placeholderTextColor={colors.muted} accessibilityLabel={`Weight in ${weightUnit}`} style={fieldStyle} />

      <Text style={{ ...typography.label, marginTop: spacing.md, marginBottom: spacing.xs }}>Temperature</Text>
      <View style={{ flexDirection: 'row', gap: spacing.xs, marginBottom: spacing.xs }}>
        {(['c', 'f'] as const).map((unit) => <ChoicePill key={unit} label={unit === 'c' ? '°C' : '°F'} selected={temperatureUnit === unit} onPress={() => changeTemperatureUnit(unit)} />)}
      </View>
      <TextInput value={temperature} onChangeText={(value) => { setTemperature(value); setSaved(false); }} keyboardType="decimal-pad" placeholder={`Temperature (°${temperatureUnit.toUpperCase()})`} placeholderTextColor={colors.muted} accessibilityLabel={`Temperature in °${temperatureUnit.toUpperCase()}`} style={fieldStyle} />

      <Text style={{ ...typography.label, marginTop: spacing.md, marginBottom: spacing.xs }}>Medicine (optional)</Text>
      <TextInput value={medicine} onChangeText={(value) => { setMedicine(value); setSaved(false); }} maxLength={500} placeholder="Name or note" placeholderTextColor={colors.muted} accessibilityLabel="Medicine taken" style={fieldStyle} />

      <Text style={{ ...typography.label, marginTop: spacing.md, marginBottom: spacing.xs }}>Ovulation test</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
        {([
          ['positive', 'Positive'],
          ['negative', 'Negative'],
          ['unclear', 'Unclear'],
        ] as const).map(([value, label]) => <ChoicePill key={value} label={label} selected={ovulationTest === value} onPress={() => { setOvulationTest(ovulationTest === value ? undefined : value); setSaved(false); }} />)}
      </View>

      <View style={{ height: 1, backgroundColor: colors.line, marginVertical: spacing.md }} />
      <ChoicePill
        label="I did a breast self-exam"
        selected={breastSelfExam}
        onPress={() => {
          setBreastSelfExam(!breastSelfExam);
          if (breastSelfExam) setBreastChanges(undefined);
          setSaved(false);
        }}
      />
      {breastSelfExam && <>
        <Text style={{ ...typography.caption, marginTop: spacing.md, marginBottom: spacing.xs }}>Did you notice a change?</Text>
        <View style={{ flexDirection: 'row', gap: spacing.xs }}>
          <ChoicePill label="No changes" selected={breastChanges === false} onPress={() => { setBreastChanges(false); setSaved(false); }} />
          <ChoicePill label="Yes, a change" selected={breastChanges === true} onPress={() => { setBreastChanges(true); setSaved(false); }} />
        </View>
        {breastChanges === true && <Text accessibilityRole="alert" style={{ ...typography.small, color: colors.plumDark, marginTop: spacing.sm }}>
          If you noticed a lump or another breast change, consider contacting a clinician for personalized advice.
        </Text>}
      </>}
    </Card>

    <SectionHeader title="Notes" detail="Only for you" />
    <TextInput value={notes} onChangeText={(value) => { setNotes(value); setSaved(false); }} maxLength={2000} multiline placeholder="Anything else you’d like to remember?" placeholderTextColor={colors.muted} accessibilityLabel="Personal notes" style={[fieldStyle, { minHeight: 110, textAlignVertical: 'top' }]} />
    {isFutureDate && <Text accessibilityRole="alert" style={{ ...typography.caption, color: colors.danger, textAlign: 'center' }}>Future dates cannot be logged.</Text>}
    <Button title={saving ? 'Saving…' : 'Save check-in'} onPress={() => void save()} loading={saving} disabled={isFutureDate} icon={saved ? 'check' : 'save'} />
    {saved && <Text accessibilityRole="alert" style={{ ...typography.small, color: colors.sageDark, textAlign: 'center', marginTop: spacing.sm }}>Your check-in is saved on this device.</Text>}
    {data.logs[date] && <Button title="Delete this day’s check-in" variant="ghost" icon="trash-2" onPress={deleteSavedLog} style={{ marginTop: spacing.sm }} />}
  </Screen>;
}

function RatingRow({ label, value, onChange, accessibilityPrefix }: { label: string; value?: number; onChange: (value: number | undefined) => void; accessibilityPrefix: string }) {
  const { colors, typography } = useTheme();
  return <View style={{ marginTop: spacing.sm }}>
    <Text style={{ ...typography.label, marginBottom: spacing.xs }}>{label}</Text>
    <View style={{ flexDirection: 'row', gap: spacing.xs }}>
      {severityLabels.map((detail, index) => {
        const rating = index + 1;
        return <Pressable
          key={rating}
          accessibilityRole="radio"
          accessibilityLabel={`${accessibilityPrefix}: ${detail}`}
          accessibilityState={{ selected: value === rating }}
          onPress={() => onChange(value === rating ? undefined : rating)}
          style={{ flex: 1, minHeight: 44, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: value === rating ? colors.plum : colors.background, borderWidth: 1, borderColor: value === rating ? colors.plum : colors.line }}
        >
          <Text style={{ ...typography.caption, color: value === rating ? colors.surface : colors.muted }}>{rating}</Text>
        </Pressable>;
      })}
    </View>
    <Text style={{ ...typography.caption, marginTop: 3 }}>1 very mild · 5 very strong</Text>
    {value !== undefined && <Pressable accessibilityRole="button" onPress={() => onChange(undefined)} style={{ minHeight: 40, justifyContent: 'center' }}>
      <Text style={{ ...typography.caption, color: colors.plum }}>Clear optional rating</Text>
    </Pressable>}
  </View>;
}

function ChoicePill({ label, selected, onPress, style, icon }: { label: string; selected: boolean; onPress: () => void; style?: object; icon?: keyof typeof Feather.glyphMap }) {
  const { colors, typography } = useTheme();
  return <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: selected }} onPress={onPress} style={({ pressed }) => [{
    minHeight: 42, borderRadius: radius.pill, paddingHorizontal: spacing.md, justifyContent: 'center', alignItems: 'center', flexDirection: 'row',
    backgroundColor: selected ? colors.blush : colors.background, borderWidth: 1, borderColor: selected ? colors.rose : colors.line, opacity: pressed ? 0.75 : 1,
  }, style]}>
    {icon && <Feather name={icon} size={14} color={selected ? colors.plum : colors.muted} style={{ marginRight: spacing.xs }} />}
    <Text style={{ ...typography.small, fontSize: 14, color: selected ? colors.plumDark : colors.ink }}>{label}</Text>
  </Pressable>;
}
