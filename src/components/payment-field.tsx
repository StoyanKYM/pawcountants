import { Field } from '@/components/field';
import { OptionGroup } from '@/components/option-group';
import { strings } from '@/i18n';
import { payments, type Payment } from '@/lib/payment';

type PaymentFieldProps = {
  /** Null while nothing is chosen, for example in an expense from before there was a choice. */
  value: Payment | null;
  onChange: (payment: Payment) => void;
};

/** Asks how an expense was paid. It can stay without an answer. */
export function PaymentField({ value, onChange }: PaymentFieldProps) {
  return (
    <Field label={strings.payment.title}>
      <OptionGroup
        options={payments.map((payment) => ({ label: strings.payment[payment], value: payment }))}
        selected={value}
        onSelect={onChange}
      />
    </Field>
  );
}
