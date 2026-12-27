import { Card } from '@/components/card';
import { ListRow } from '@/components/list-row';
import type { Recurring } from '@/db/recurring';
import { useToday } from '@/hooks/use-today';
import { strings } from '@/i18n';
import { formatShortDate } from '@/lib/dates';

type RemindersProps = {
  reminders: Recurring[];
  onAnswer: (reminder: Recurring) => void;
};

/** The payments that wait for their amount, like this month's electricity. */
export function Reminders({ reminders, onAnswer }: RemindersProps) {
  const today = useToday();

  return (
    <Card title={strings.reminders.title} hint={strings.reminders.hint}>
      {reminders.map((reminder, index) => (
        <ListRow
          key={reminder.id}
          color={reminder.categoryColor}
          title={reminder.name}
          details={`${reminder.categoryName} · ${formatShortDate(reminder.nextDate, today)}`}
          value={strings.reminders.enter}
          isAction
          isLast={index === reminders.length - 1}
          accessibilityHint={strings.reminders.enterHint}
          onPress={() => onAnswer(reminder)}
        />
      ))}
    </Card>
  );
}
