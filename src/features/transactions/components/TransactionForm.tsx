import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { FormSection } from "../../../components/ui/FormSection";
import { InlineFinancialSetup } from "../../../components/ui/InlineFinancialSetup";
import { localDateInput } from "../../../lib/formatters";
import { useLanguage } from "../../../lib/i18n/useLanguage";
import type { Account } from "../../accounts/types";
import type {
  Category,
  TransactionType,
} from "../../categories/types";
import {
  createTransactionSchema,
  type TransactionFormData,
} from "../transaction-schemas";

type TransactionFormProps = {
  accounts: Account[];
  categories: Category[];
  defaultValues?: Partial<TransactionFormData>;
  submitLabel: string;
  isSubmitting: boolean;
  paymentFirst?: boolean;
  onSubmit: (data: TransactionFormData) => void;
  onCancel: () => void;
};

const transactionTypes: TransactionType[] = [2, 1];

export function TransactionForm({
  accounts,
  categories,
  defaultValues,
  submitLabel,
  isSubmitting,
  paymentFirst = false,
  onSubmit,
  onCancel,
}: TransactionFormProps) {
  const { t, language } = useLanguage();
  const pt = language === "pt-BR";

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors },
  } = useForm<TransactionFormData>({
    resolver: zodResolver(createTransactionSchema(t)),
    defaultValues: {
      description: defaultValues?.description ?? "",
      amount: defaultValues?.amount,
      date: defaultValues?.date ?? localDateInput(),
      type: defaultValues?.type ?? 2,
      accountId: defaultValues?.accountId ?? (accounts.length === 1 ? accounts[0].id : ""),
      categoryId: defaultValues?.categoryId ?? "",
    },
  });

  const selectedType = useWatch({
    control,
    name: "type",
  });

  const selectedAccount = useWatch({ control, name: "accountId" });
  const selectedCategory = useWatch({ control, name: "categoryId" });

  const availableCategories = categories.filter(
    (category) => category.type === selectedType
  );

  const typeRegistration = register("type", {
    valueAsNumber: true,
  });

  const paymentSection = (
    <FormSection title={pt ? "Conta e categoria" : "Account and category"}>
      <div className="min-w-0 sm:col-span-2">
        {paymentFirst && accounts.length === 0 ? (
          <p className="text-sm font-medium text-slate-700">{selectedType === 2 ? (pt ? "Como você pagou?" : "How did you pay?") : (pt ? "Onde você recebeu?" : "Where did you receive it?")}</p>
        ) : (
          <label htmlFor="transaction-accountId" className="text-sm font-medium text-slate-700">
            {paymentFirst && selectedType === 2 ? (pt ? "Forma de pagamento" : "Payment method") : t.transactions.account}
          </label>
        )}

        <select
          hidden={paymentFirst && accounts.length === 0}
          id="transaction-accountId"
          value={selectedAccount}
          {...register("accountId")}
          className="mt-1 min-h-11 w-full rounded-md border border-slate-300 bg-white px-3 text-sm focus:outline-2 focus:outline-emerald-600"
        >
          <option value="">{t.transactions.selectAccount}</option>

          {accounts.map((account) => (
            <option key={account.id} value={account.id}>
              {account.type === 4 ? `${account.name} · ${pt ? "Crédito" : "Credit"}` : account.name}
            </option>
          ))}
        </select>

        <InlineFinancialSetup kind="account" compact={accounts.length > 0} onCreated={(id) => setValue("accountId", id, { shouldValidate: true })} />
        {errors.accountId && (
          <p className="mt-1 text-sm text-rose-600">
            {errors.accountId.message}
          </p>
        )}
      </div>
      <div>
        <label htmlFor="transaction-type" className="text-sm font-medium text-slate-700">
          {t.common.type}
        </label>

        <select
          id="transaction-type"
          {...typeRegistration}
          onChange={(event) => {
            typeRegistration.onChange(event);

            setValue("categoryId", "", {
              shouldValidate: false,
            });
          }}
          className="mt-1 min-h-11 w-full rounded-md border border-slate-300 bg-white px-3 text-sm focus:outline-2 focus:outline-emerald-600"
        >
          {transactionTypes.map((type) => (
            <option key={type} value={type}>
              {type === 1 ? t.common.income : t.common.expense}
            </option>
          ))}
        </select>

        {errors.type && (
          <p className="mt-1 text-sm text-rose-600">
            {errors.type.message}
          </p>
        )}
      </div>
      <div>
        <label htmlFor="transaction-categoryId" className="text-sm font-medium text-slate-700">
          {t.transactions.category}
        </label>

        <select
          id="transaction-categoryId"
          value={selectedCategory}
          {...register("categoryId")}
          className="mt-1 min-h-11 w-full rounded-md border border-slate-300 bg-white px-3 text-sm focus:outline-2 focus:outline-emerald-600"
        >
          <option value="">{t.transactions.selectCategory}</option>

          {availableCategories.map((category) => (
            <option
              key={category.id}
              value={category.id}
            >
              {category.name}
            </option>
          ))}
        </select>

        <InlineFinancialSetup key={selectedType} kind="category" type={selectedType} suggestion={selectedType === 2 ? (pt ? "Outros gastos" : "Other expenses") : (pt ? "Outras receitas" : "Other income")}
          onCreated={(id) => setValue("categoryId", id, { shouldValidate: true })} />
        {errors.categoryId && (
          <p className="mt-1 text-sm text-rose-600">
            {errors.categoryId.message}
          </p>
        )}
      </div>
    </FormSection>
  );

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="space-y-5"
    >
      {paymentFirst && paymentSection}
      <FormSection title={pt ? "Dados do lançamento" : "Entry details"}>
        <div className="sm:col-span-2">
          <label htmlFor="transaction-description" className="text-sm font-medium text-slate-700">
            {t.transactions.descriptionLabel}
          </label>

          <input
            type="text"
            placeholder={t.transactions.descriptionPlaceholder}
            id="transaction-description"
            {...register("description")}
            className="mt-1 min-h-11 w-full rounded-md border border-slate-300 bg-white px-3 text-sm focus:outline-2 focus:outline-emerald-600"
          />

          {errors.description && (
            <p className="mt-1 text-sm text-rose-600">
              {errors.description.message}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="transaction-amount" className="text-sm font-medium text-slate-700">
            {t.transactions.amount}
          </label>

          <input
            type="number"
            inputMode="decimal"
            placeholder={t.placeholders.amount}
            step="0.01"
            min="0"
            id="transaction-amount"
            {...register("amount", {
              valueAsNumber: true,
            })}
            className="mt-1 min-h-11 w-full rounded-md border border-slate-300 bg-white px-3 text-sm focus:outline-2 focus:outline-emerald-600"
          />

          {errors.amount && (
            <p className="mt-1 text-sm text-rose-600">
              {errors.amount.message}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="transaction-date" className="text-sm font-medium text-slate-700">
            {t.transactions.date}
          </label>

          <input
            type="date"
            id="transaction-date"
            {...register("date")}
            className="mt-1 min-h-11 w-full rounded-md border border-slate-300 bg-white px-3 text-sm focus:outline-2 focus:outline-emerald-600"
          />

          {errors.date && (
            <p className="mt-1 text-sm text-rose-600">
              {errors.date.message}
            </p>
          )}
        </div>
      </FormSection>
      {!paymentFirst && paymentSection}

      <div className="flex flex-wrap gap-2 border-t border-slate-300 pt-4">
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex min-h-11 items-center rounded-md bg-emerald-600 px-4 text-sm font-medium text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? t.common.saving : submitLabel}
        </button>

        <button
          type="button"
          onClick={onCancel}
          disabled={isSubmitting}
          className="inline-flex min-h-11 items-center rounded-md border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
        >
          {t.common.cancel}
        </button>
      </div>
    </form>
  );
}
