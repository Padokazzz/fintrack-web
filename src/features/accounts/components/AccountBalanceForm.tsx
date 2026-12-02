import { useState } from "react";
import { Alert } from "../../../components/ui/Alert";
import { useLanguage } from "../../../lib/i18n/useLanguage";
import type { Account } from "../types";

type Props = {
  account: Account;
  isSaving: boolean;
  error?: string;
  onSave: (balance: number) => void;
};

export function AccountBalanceForm({ account, isSaving, error, onSave }: Props) {
  const { locale, t } = useLanguage();
  const labels = t.accounts;
  const [value, setValue] = useState(() => new Intl.NumberFormat(locale, {
    useGrouping: false,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(account.currentBalance));
  const amount = value.trim();
  const valid = /^-?\d{1,16}(?:[.,]\d{1,2})?$/.test(amount);

  return (
    <form className="space-y-4" onSubmit={(event) => {
      event.preventDefault();
      if (valid && !isSaving) onSave(Number(amount.replace(",", ".")));
    }}>
      <p className="text-sm font-medium">{account.name}</p>
      <label className="grid gap-1 text-sm font-medium">
        {labels.newBalance}
        <input value={value} onChange={(event) => setValue(event.target.value)} inputMode="decimal"
          required aria-invalid={amount !== "" && !valid} aria-describedby="balance-adjustment-hint"
          className="min-h-11 rounded-md border border-slate-300 px-3" />
      </label>
      <p id="balance-adjustment-hint" className="text-sm text-slate-600">
        {account.type === 4 ? labels.cardBalanceHint : labels.balanceHint}
      </p>
      {amount !== "" && !valid && <p className="text-sm text-rose-700">{labels.invalidBalance}</p>}
      {error && <Alert variant="error">{error}</Alert>}
      <button type="submit" disabled={!valid || isSaving}
        className="min-h-11 rounded-md bg-emerald-700 px-4 text-sm font-medium text-white disabled:opacity-60">
        {isSaving ? t.common.saving : labels.saveBalance}
      </button>
    </form>
  );
}
