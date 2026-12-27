import { EmptyScreen } from '@/components/empty-screen';
import { strings } from '@/i18n';

export default function ReportsScreen() {
  return (
    <EmptyScreen
      mascot="hedgehog"
      heading={strings.reports.heading}
      description={strings.reports.description}
    />
  );
}
