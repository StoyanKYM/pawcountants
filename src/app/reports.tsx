import { ScrollView, StyleSheet, Text } from 'react-native';

import { CategoryTotals, getFullBar } from '@/components/category-totals';
import { Highlights } from '@/components/highlights';
import { MonthBars } from '@/components/month-bars';
import { OptionGroup } from '@/components/option-group';
import { Page } from '@/components/page';
import { PeriodSwitcher } from '@/components/period-switcher';
import { Totals } from '@/components/totals';
import { Spacing, Typography } from '@/constants/theme';
import { useReport } from '@/hooks/use-report';
import { useTheme } from '@/hooks/use-theme';
import { strings } from '@/i18n';
import { formatMonthName, formatPeriod } from '@/lib/dates';

const text = strings.reports;

export default function ReportsScreen() {
  const theme = useTheme();
  const { loaded, showKind, showMonth, move } = useReport();

  // Only for a moment, while the first report is loading.
  if (!loaded) {
    return (
      <Page mascot="hedgehog" hero={null}>
        {null}
      </Page>
    );
  }

  const { kind, period, report, previous, isOngoing } = loaded;
  const isYear = kind === 'year';
  const { spendingTotals, savingsTotals, spent, saved, months, count } = report;
  const fullBar = getFullBar(spendingTotals, savingsTotals);
  const usedMonths = months.filter((month) => month !== null).length;
  /** With one month, the average would only repeat the total. */
  const averageOver = isYear && usedMonths > 1 ? usedMonths : undefined;

  return (
    <Page
      mascot="hedgehog"
      top={
        <PeriodSwitcher
          label={formatPeriod(period)}
          previousLabel={isYear ? text.previousYear : strings.home.previousMonth}
          nextLabel={isYear ? text.nextYear : strings.home.nextMonth}
          onMove={move}
        />
      }
      hero={
        <Text
          accessibilityRole="header"
          maxFontSizeMultiplier={1}
          style={[Typography.title, { color: theme.text }]}>
          {isYear ? text.yearTitle(period) : text.monthTitle(formatMonthName(period))}
        </Text>
      }>
      {/* A new list for every report, so that it always starts at the top. */}
      <ScrollView key={period} contentContainerStyle={styles.content}>
        <OptionGroup
          options={[
            { label: text.month, value: 'month' },
            { label: text.year, value: 'year' },
          ]}
          selected={kind}
          onSelect={showKind}
        />
        {count === 0 ? (
          <Text style={[Typography.body, styles.empty, { color: theme.textSecondary }]}>
            {strings.home.empty(formatPeriod(period))}
          </Text>
        ) : (
          <>
            <Totals spent={spent} saved={saved} />
            {isYear && spent > 0 && <MonthBars year={period} months={months} onOpen={showMonth} />}
            <Highlights
              period={period}
              report={report}
              previous={previous}
              isOngoing={isOngoing}
            />
            {averageOver && (
              <Text style={[Typography.small, { color: theme.textSecondary }]}>
                {text.averageHint(averageOver)}
              </Text>
            )}
            {spendingTotals.length > 0 && (
              <CategoryTotals
                title={strings.home.byCategory}
                totals={spendingTotals}
                fullBar={fullBar}
                averageOver={averageOver}
              />
            )}
            {savingsTotals.length > 0 && (
              <CategoryTotals
                title={strings.home.savings}
                totals={savingsTotals}
                fullBar={fullBar}
                averageOver={averageOver}
              />
            )}
          </>
        )}
      </ScrollView>
    </Page>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    padding: Spacing.large,
    gap: Spacing.large + Spacing.small,
  },
  empty: {
    margin: 'auto',
    textAlign: 'center',
  },
});
