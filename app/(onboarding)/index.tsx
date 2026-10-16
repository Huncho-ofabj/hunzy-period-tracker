import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Button } from '../../components/Button';
import { ProgressIndicator } from '../../components/ProgressIndicator';
import { Screen } from '../../components/Screen';
import { radius, spacing } from '../../constants/theme';
import { useApp } from '../../store/AppContext';
import { useTheme } from '../../store/ThemeContext';
import { Goal } from '../../types';
import { addDays, formatDateInput, parseDateInput } from '../../utils/dates';

const goals = ['Understand my cycle', 'Feel more prepared', 'Track my wellbeing', 'Trying to conceive'];

export default function OnboardingScreen() {
  const router = useRouter();
  const { saveOnboarding } = useApp();
  const { colors, typography } = useTheme();
  const fieldStyle = { ...typography.body, minHeight: 54, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, paddingHorizontal: spacing.md, backgroundColor: colors.surface };
  const [step, setStep] = useState(0);
  const [cycleLength, setCycleLength] = useState('28');
  const [periodLength, setPeriodLength] = useState('5');
  const [lastPeriod, setLastPeriod] = useState(formatDateInput(new Date()));
  const [goal, setGoal] = useState<Goal | null>(null);
  const [saving, setSaving] = useState(false);
  const progress = useMemo(() => Math.min((step + 1) / 6, 1), [step]);

  const finish = async () => {
    const cycle = Number(cycleLength);
    const period = Number(periodLength);
    const date = parseDateInput(lastPeriod);
    if (!Number.isInteger(cycle) || cycle < 21 || cycle > 45) {
      Alert.alert('Check your cycle length', 'Enter a number between 21 and 45 days.');
      setStep(3);
      return;
    }
    if (!Number.isInteger(period) || period < 2 || period > 10) {
      Alert.alert('Check your period length', 'Enter a number between 2 and 10 days.');
      setStep(3);
      return;
    }
    if (!date || date.getTime() > new Date().setHours(23, 59, 59, 999)) {
      Alert.alert('Check the date', 'Enter your last period start date as YYYY-MM-DD, not a future date.');
      setStep(4);
      return;
    }
    setSaving(true);
    try {
      await saveOnboarding({ cycleLength: cycle, periodLength: period, lastPeriodStart: formatDateInput(date), goal });
      router.replace('/(tabs)');
    } catch {
      Alert.alert('Could not save setup', 'Please try again. Your information has not been saved.');
    } finally {
      setSaving(false);
    }
  };

  const next = () => {
    if (step < 5) setStep(step + 1);
    else void finish();
  };

  return (
    <Screen scroll={false} style={{ paddingHorizontal: 0 }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={{ paddingHorizontal: spacing.xl, paddingTop: spacing.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
              <Feather name="refresh-cw" size={19} color={colors.plum} />
              <Text style={typography.brand}>HUNZY</Text>
              <Feather name="heart" size={13} color={colors.rose} />
            </View>
            {step > 0 && step < 5 && <Pressable onPress={() => setStep(5)} hitSlop={12}><Text style={{ ...typography.small, color: colors.muted }}>Skip</Text></Pressable>}
          </View>
          <ProgressIndicator progress={progress} />
        </View>
        <ScrollView contentContainerStyle={{ flexGrow: 1, paddingHorizontal: spacing.xl, paddingTop: spacing.xl }} keyboardShouldPersistTaps="handled">
          {step === 0 && <View style={{ flex: 1, justifyContent: 'center' }}>
            <View style={{ width: 128, height: 128, borderRadius: 64, alignItems: 'center', justifyContent: 'center', alignSelf: 'center', backgroundColor: colors.blush, marginBottom: spacing.xxl }}>
              <Feather name="sun" size={58} color={colors.plum} />
            </View>
            <Text style={{ ...typography.eyebrow, color: colors.plum, textAlign: 'center' }}>A LITTLE MORE IN TUNE</Text>
            <Text style={{ ...typography.display, textAlign: 'center', marginTop: spacing.md }}>Your cycle,{'\n'}your way.</Text>
            <Text style={{ ...typography.body, textAlign: 'center', color: colors.muted, marginTop: spacing.md }}>A thoughtful space to understand your cycle and notice how you feel.</Text>
          </View>}
          {step === 1 && <WelcomeStep icon="activity" eyebrow="MADE FOR YOUR RHYTHM" title="Get to know your patterns" description="HUNZY brings your cycle dates, daily notes and wellbeing into one calm, private place." />}
          {step === 2 && <WelcomeStep icon="lock" eyebrow="PRIVATE BY DESIGN" title="Your body. Your data." description="Your entries stay on this device. No account is needed, and you can clear your data whenever you choose." />}
          {step === 3 && <View style={{ flex: 1, justifyContent: 'center' }}>
            <Text style={{ ...typography.eyebrow, color: colors.plum }}>LET'S GET THE BASICS</Text>
            <Text style={{ ...typography.title, marginTop: spacing.sm }}>A little about your cycle</Text>
            <Text style={{ ...typography.body, color: colors.muted, marginTop: spacing.sm, marginBottom: spacing.xl }}>These are starting points, not expectations. You can change them later.</Text>
            <NumberField label="Typical cycle length" value={cycleLength} onChangeText={setCycleLength} suffix="days" />
            <NumberField label="Typical period length" value={periodLength} onChangeText={setPeriodLength} suffix="days" />
          </View>}
          {step === 4 && <View style={{ flex: 1, justifyContent: 'center' }}>
            <Text style={{ ...typography.eyebrow, color: colors.plum }}>START WHERE YOU ARE</Text>
            <Text style={{ ...typography.title, marginTop: spacing.sm }}>When did your last period start?</Text>
            <Text style={{ ...typography.body, color: colors.muted, marginTop: spacing.sm, marginBottom: spacing.xl }}>Use YYYY-MM-DD. If you aren't sure, choose your best estimate.</Text>
            <TextInput value={lastPeriod} onChangeText={setLastPeriod} placeholder="YYYY-MM-DD" keyboardType="numbers-and-punctuation" accessibilityLabel="Last period start date, year month day" style={fieldStyle} />
            <Pressable onPress={() => setLastPeriod(formatDateInput(addDays(new Date(), -7)))} style={{ marginTop: spacing.md }}><Text style={{ ...typography.small, color: colors.plum }}>Use a date one week ago</Text></Pressable>
          </View>}
          {step === 5 && <View style={{ flex: 1, justifyContent: 'center' }}>
            <Text style={{ ...typography.eyebrow, color: colors.plum }}>MADE FOR YOU</Text>
            <Text style={{ ...typography.title, marginTop: spacing.sm }}>What brings you here?</Text>
            <Text style={{ ...typography.body, color: colors.muted, marginTop: spacing.sm, marginBottom: spacing.xl }}>Optional — pick what feels right.</Text>
            {goals.map((item) => <Pressable key={item} accessibilityRole="radio" accessibilityState={{ selected: goal === item }} onPress={() => setGoal(goal === item ? null : item as Goal)} style={{ padding: spacing.md, borderRadius: radius.md, marginBottom: spacing.sm, backgroundColor: goal === item ? colors.blush : colors.surface, borderWidth: 1, borderColor: goal === item ? colors.plum : colors.line, flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ ...typography.body }}>{item}</Text>{goal === item && <Feather name="check" size={20} color={colors.plum} />}
            </Pressable>)}
          </View>}
        </ScrollView>
        <View style={{ paddingHorizontal: spacing.xl, paddingVertical: spacing.lg, gap: spacing.sm }}>
          {step === 4 && <Text style={{ ...typography.caption, color: colors.muted, textAlign: 'center' }}>Cycle timing varies. HUNZY offers simple estimates, not medical advice.</Text>}
          <Button title={step === 5 ? 'Finish setup' : 'Continue'} onPress={next} loading={saving} />
          {step > 0 && <Button title="Back" variant="ghost" onPress={() => setStep(step - 1)} />}
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

function WelcomeStep({ icon, eyebrow, title, description }: { icon: keyof typeof Feather.glyphMap; eyebrow: string; title: string; description: string }) {
  const { colors, typography } = useTheme();
  return <View style={{ flex: 1, justifyContent: 'center' }}>
    <View style={{ width: 104, height: 104, borderRadius: 52, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.blush, marginBottom: spacing.xl }}>
      <Feather name={icon} size={42} color={colors.plum} />
    </View>
    <Text style={{ ...typography.eyebrow, color: colors.plum }}>{eyebrow}</Text>
    <Text style={{ ...typography.title, marginTop: spacing.sm }}>{title}</Text>
    <Text style={{ ...typography.body, color: colors.muted, marginTop: spacing.md }}>{description}</Text>
  </View>;
}

function NumberField({ label, value, onChangeText, suffix }: { label: string; value: string; onChangeText: (value: string) => void; suffix: string }) {
  const { colors, typography } = useTheme();
  return <View style={{ marginBottom: spacing.lg }}>
    <Text style={{ ...typography.label, marginBottom: spacing.xs }}>{label}</Text>
    <View style={{ flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, paddingHorizontal: spacing.md, backgroundColor: colors.surface }}>
      <TextInput value={value} onChangeText={onChangeText} keyboardType="number-pad" maxLength={2} accessibilityLabel={label} style={{ ...typography.body, flex: 1, paddingVertical: spacing.md }} />
      <Text style={{ ...typography.small, color: colors.muted }}>{suffix}</Text>
    </View>
  </View>;
}
