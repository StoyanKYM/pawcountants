import { EmptyScreen } from '@/components/empty-screen';
import { strings } from '@/i18n';

export default function ScanScreen() {
  return (
    <EmptyScreen
      mascot="kiwi"
      heading={strings.scan.heading}
      description={strings.scan.description}
    />
  );
}
