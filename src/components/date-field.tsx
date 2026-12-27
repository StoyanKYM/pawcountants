import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { IconButton } from '@/components/icon-button';
import { Radius, Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useToday } from '@/hooks/use-today';
import { strings } from '@/i18n';
import { addDays, formatDate, fromDateText, toDateText } from '@/lib/dates';

type DateFieldProps = {
  /** Read out by screen readers. */
  label: string;
  /** For example "2026-12-26". */
  value: string;
  onChange: (value: string) => void;
};

/** The arrows go one day back or forward. On Android, tapping the date opens the calendar. */
export function DateField({ label, value, onChange }: DateFieldProps) {
  const theme = useTheme();
  const today = useToday();
  const shownDate = value === today ? strings.expenses.today : formatDate(value);

  function openCalendar() {
    DateTimePickerAndroid.open({
      mode: 'date',
      value: fromDateText(value),
      onValueChange: (_, date) => onChange(toDateText(date)),
      onDismiss: () => {},
    });
  }

  return (
    <View style={[styles.field, { borderColor: theme.fieldBorder, backgroundColor: theme.card }]}>
      <IconButton
        icon={{ ios: 'chevron.left', android: 'chevron_left', web: 'chevron_left' }}
        label={strings.expenses.previousDay}
        onPress={() => onChange(addDays(value, -1))}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${shownDate}`}
        disabled={Platform.OS !== 'android'}
        onPress={openCalendar}
        style={styles.date}>
        <Text style={[Typography.label, { color: theme.text }]}>{shownDate}</Text>
      </Pressable>
      <IconButton
        icon={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
        label={strings.expenses.nextDay}
        onPress={() => onChange(addDays(value, 1))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: Radius.field,
  },
  date: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
