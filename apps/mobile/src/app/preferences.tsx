import { useEffect, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MinimalHeader } from '@/components/MinimalHeader';
import { OutlineButton } from '@/components/OutlineButton';
import { patchJSON } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { getProgressSummary, ProgressSummary } from '@/lib/progress';
import { notifyProgressChanged } from '@/lib/progressEvents';
import { cancelReviewReminders, loadReminderSettings, reminderHours, ReminderSettings, requestReminderPermission, saveReminderSettings, syncReviewReminder } from '@/lib/reminders';
import { colors, layout, radii, spacing, type } from '@/lib/theme';

const goals = [5, 10, 20] as const;
export default function PreferencesScreen() {
  const { logout, user } = useAuth();
  const [progress, setProgress] = useState<ProgressSummary | null>(null);
  const [reminder, setReminder] = useState<ReminderSettings>({ enabled: false, hour: 19 });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!user) return;
    let active = true;
    Promise.all([getProgressSummary(), loadReminderSettings(user.id)]).then(([summary, settings]) => {
      if (active) { setProgress(summary); setReminder(settings); }
    }).catch(() => { if (active) setMessage('Could not load all preferences. Try opening this page again.'); });
    return () => { active = false; };
  }, [user]);

  async function setGoal(goal: number) {
    if (busy || !progress) return;
    setBusy(true); setMessage('');
    try {
      await patchJSON('/profile/preferences', { dailyGoal: goal });
      setProgress({ ...progress, dailyGoal: goal });
      notifyProgressChanged();
    } catch { setMessage('Your goal was not saved. Please try again.'); }
    finally { setBusy(false); }
  }

  async function changeReminder(settings: ReminderSettings) {
    if (busy || !user) return;
    setBusy(true); setMessage('');
    try {
      if (settings.enabled && !reminder.enabled && !await requestReminderPermission()) {
        setMessage(Platform.OS === 'web' ? 'Reminders are available in the iPhone app.' : 'Allow notifications in your device settings to use reminders.');
        return;
      }
      await saveReminderSettings(user.id, settings);
      setReminder(settings);
      if (settings.enabled) {
        const summary = await getProgressSummary();
        setProgress(summary);
        await syncReviewReminder(user.id, summary);
      } else await cancelReviewReminders();
    } catch {
      setReminder(reminder);
      try {
        await saveReminderSettings(user.id, reminder);
        if (reminder.enabled && progress) await syncReviewReminder(user.id, progress);
      } catch { /* The error message below still explains the failed update. */ }
      setMessage('Reminder settings could not be updated. Please try again.');
    }
    finally { setBusy(false); }
  }

  return <SafeAreaView style={layout.screen}>
    <ScrollView contentContainerStyle={styles.page}>
      <MinimalHeader backHref="/home" title="Preferences" />
      <View style={styles.intro}>
        <Text accessibilityRole="header" style={type.title}>Make it yours.</Text>
        <Text style={type.body}>A little practice fits better when it follows your day.</Text>
      </View>

      <View style={styles.section}>
        <Text accessibilityRole="header" style={type.heading}>Daily target</Text>
        <Text style={type.body}>Count distinct words, whether you practice a category or explore the map.</Text>
        <View style={styles.choices}>
          {goals.map((goal) => <Pressable key={goal} accessibilityRole="radio" accessibilityLabel={`${goal} words per day`}
            accessibilityState={{ checked: progress?.dailyGoal === goal, disabled: busy || !progress }} disabled={busy || !progress}
            onPress={() => { void setGoal(goal); }} style={[styles.choice, progress?.dailyGoal === goal && styles.selected]}>
            <Text style={[styles.choiceText, progress?.dailyGoal === goal && styles.selectedText]}>{goal} words</Text>
          </Pressable>)}
        </View>
      </View>

      <View style={styles.section}>
        <Text accessibilityRole="header" style={type.heading}>Review reminders</Text>
        <Text style={type.body}>One reminder when words are ready. You can turn it off at any time.</Text>
        <OutlineButton label={reminder.enabled ? 'Turn reminders off' : 'Enable reminders'}
          variant={reminder.enabled ? 'outline' : 'primary'} disabled={busy || !progress}
          onPress={() => { void changeReminder({ ...reminder, enabled: !reminder.enabled }); }} />
        {reminder.enabled ? <>
          <Text style={type.label}>Your local time</Text>
          <View style={styles.choices}>
            {reminderHours.map((hour) => <Pressable key={hour} accessibilityRole="radio" accessibilityLabel={`${hour}:00 reminder`}
              accessibilityState={{ checked: reminder.hour === hour, disabled: busy }} disabled={busy}
              onPress={() => { void changeReminder({ enabled: true, hour }); }} style={[styles.choice, reminder.hour === hour && styles.selected]}>
              <Text style={[styles.choiceText, reminder.hour === hour && styles.selectedText]}>{String(hour).padStart(2, '0')}:00</Text>
            </Pressable>)}
          </View>
        </> : null}
      </View>

      {message ? <Text accessibilityLiveRegion="polite" style={type.caption}>{message}</Text> : null}
      <View style={styles.logout}><OutlineButton label="Log out" variant="text" onPress={() => { void logout(); }} /></View>
    </ScrollView>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  page: { ...layout.page, flexGrow: 1 }, intro: { gap: spacing.lg },
  section: { borderTopColor: colors.line, borderTopWidth: 1, gap: spacing.lg, paddingTop: spacing.xl },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  choice: { borderColor: colors.line, borderRadius: radii.pill, borderWidth: 1, minHeight: 48, justifyContent: 'center', paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  selected: { backgroundColor: colors.ink, borderColor: colors.ink },
  choiceText: type.label, selectedText: { color: colors.white },
  logout: { marginTop: 'auto', alignItems: 'flex-start' },
});
