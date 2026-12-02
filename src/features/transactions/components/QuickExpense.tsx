import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Alert } from "../../../components/ui/Alert";
import { FormDialog } from "../../../components/ui/FormDialog";
import { useLanguage } from "../../../lib/i18n/useLanguage";
import { getAccounts } from "../../accounts/accounts-service";
import { getCategories } from "../../categories/categories-service";
import { createTransaction } from "../transactions-service";
import { TransactionForm } from "./TransactionForm";

export function QuickExpense() {
  const { t, language } = useLanguage();
  const pt = language === "pt-BR";
  const [open, setOpen] = useState(false);
  const client = useQueryClient();
  const accounts = useQuery({ queryKey: ["accounts"], queryFn: getAccounts });
  const categories = useQuery({ queryKey: ["categories"], queryFn: getCategories, enabled: open });
  const firstEntry = accounts.data?.length === 0;
  const create = useMutation({
    mutationFn: createTransaction,
    onSuccess: async () => {
      await Promise.all([
        "transactions", "accounts", "overall-balance", "monthly-summary", "category-totals", "recurrence-agenda", "spending-insights",
      ].map((key) => client.invalidateQueries({ queryKey: [key] })));
      setOpen(false);
    },
  });

  return (
    <section className="space-y-3">
      {!open && accounts.isPending && <p role="status" className="text-sm text-slate-500">{pt ? "Carregando contas…" : "Loading accounts…"}</p>}
      {!open && accounts.isError && !accounts.data && (
        <Alert variant="error">
          {pt ? "Não foi possível carregar suas contas." : "Could not load your accounts."}
          <button type="button" className="ml-2 min-h-11 underline" onClick={() => void accounts.refetch()}>
            {pt ? "Tentar novamente" : "Try again"}
          </button>
        </Alert>
      )}
      {accounts.data && (
        <div className={firstEntry ? "space-y-3 rounded-lg border border-slate-200 bg-white p-4" : undefined}>
          {firstEntry && <p className="text-sm text-slate-600">{pt
            ? "Na primeira despesa, você pode cadastrar uma conta bancária, um cartão ou uma carteira de dinheiro."
            : "For your first expense, you can add a bank account, a credit card, or a cash wallet."}</p>}
          <button type="button" aria-haspopup="dialog" className="min-h-11 w-full rounded-md bg-emerald-700 px-4 font-semibold text-white sm:w-auto"
            onClick={() => { create.reset(); setOpen(true); }}>
            {firstEntry ? (pt ? "Registrar primeira despesa" : "Record your first expense")
              : (pt ? "Registrar gasto" : "Record expense")}
          </button>
        </div>
      )}
      {!open && create.isSuccess && <Alert variant="success">{pt ? "Lançamento salvo." : "Entry saved."}</Alert>}
      {open && (
        <FormDialog
          title={t.transactions.newTransaction}
          isSaving={create.isPending}
          onDismiss={() => setOpen(false)}
        >
          <div className="space-y-3">
            {(accounts.isError || categories.isError) && <Alert variant="error">{pt ? "Não foi possível carregar contas e categorias." : "Could not load accounts and categories."}</Alert>}
            {(accounts.isPending || categories.isPending) && <p role="status">{pt ? "Carregando…" : "Loading…"}</p>}
            {create.isError && <Alert variant="error">{pt ? "Não foi possível salvar o lançamento. Confira os dados e tente novamente." : "Could not save the entry. Check the details and try again."}</Alert>}
            {accounts.data && categories.data && (
              <TransactionForm paymentFirst accounts={accounts.data} categories={categories.data}
                onSubmit={create.mutate} onCancel={() => setOpen(false)} isSubmitting={create.isPending}
                submitLabel={t.transactions.createTransaction} />
            )}
          </div>
        </FormDialog>
      )}
    </section>
  );
}
