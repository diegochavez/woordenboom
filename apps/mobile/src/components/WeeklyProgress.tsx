import { StyleSheet, Text, View } from 'react-native';
import { WeekProgress } from '@/lib/progress';
import { masteryMilestones } from '@/lib/progressMoments';
import { colors, spacing, type } from '@/lib/theme';

function localDate(value: string) {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day, 12);
}

export function WeeklyProgress({ week, masteredWords }: { week: WeekProgress; masteredWords: number }) {
  const next = masteryMilestones.find((value) => value > masteredWords);
  const daysPracticed = week.days.filter((day) => day.distinctWords > 0).length;
  return <View style={styles.section}>
    <View style={styles.heading}>
      <Text accessibilityRole="header" style={type.heading}>This week</Text>
      <Text style={type.caption}>{daysPracticed} of 7 days practiced</Text>
    </View>
    <View style={styles.days}>
      {week.days.map((day) => {
        const date = localDate(day.date);
        const practiced = day.distinctWords > 0;
        const weekday = new Intl.DateTimeFormat('en', { weekday: 'short' }).format(date);
        return <View key={day.date} accessible accessibilityLabel={`${weekday} ${date.getDate()}, ${day.distinctWords} distinct ${day.distinctWords === 1 ? 'word' : 'words'} practiced`} style={styles.day}>
          <Text style={styles.dayLabel}>{weekday.slice(0, 1)}</Text>
          <View style={[styles.dayMark, practiced && styles.dayPracticed]}>
            <Text style={[styles.dayNumber, practiced && styles.dayNumberPracticed]}>{date.getDate()}</Text>
          </View>
        </View>;
      })}
    </View>
    <Text style={styles.milestone}>
      {next ? `${masteredWords} mastered · next milestone ${next}` : `${masteredWords} words mastered`}
    </Text>
  </View>;
}

const styles = StyleSheet.create({
  section: { borderTopColor: colors.line, borderTopWidth: 1, gap: spacing.lg, paddingTop: spacing.xl },
  heading: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: spacing.sm },
  days: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.xs },
  day: { alignItems: 'center', flex: 1, gap: spacing.sm },
  dayLabel: { ...type.caption, fontSize: 12 },
  dayMark: { alignItems: 'center', justifyContent: 'center', borderColor: colors.line, borderWidth: 1, borderRadius: 999, minWidth: 30, minHeight: 30, paddingHorizontal: 3, paddingVertical: 3 },
  dayPracticed: { backgroundColor: colors.ink, borderColor: colors.ink },
  dayNumber: { ...type.label, fontSize: 12, lineHeight: 16 },
  dayNumberPracticed: { color: colors.white },
  milestone: { ...type.caption },
});
