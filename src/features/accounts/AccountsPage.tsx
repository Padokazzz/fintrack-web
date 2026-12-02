import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { Link } from "react-router-dom";
import { Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Alert } from "../../components/ui/Alert";
import { FormDialog } from "../../components/ui/FormDialog";
import { EmptyState } from "../../components/ui/EmptyState";
import { getApiErrorMessage } from "../../lib/api-error";
import { useLanguage } from "../../lib/i18n/useLanguage";
import type { AccountFormData } from "./account-schemas";
import {
  adjustAccountBalance,
  createAccount,
  deleteAccount,
  getAccounts,
  updateAccount,
} from "./accounts-service";
import { AccountBalanceForm } from "./components/AccountBalanceForm";
import { AccountCard } from "./components/AccountCard";
import { AccountForm } from "./components/AccountForm";
import type { Account } from "./types";

export function AccountsPage() {
  const queryClient = useQueryClient();
  const { t, language } = useLanguage();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);

  const [adjustingAccount, setAdjustingAccount] = useState<Account | null>(null);
  const [deletingAccount, setDeletingAccount] = useState<Account | null>(null);
  const [bankForNewCard, setBankForNewCard] = useState<Account | null>(null);

  const formHeading = useRef<HTMLHeadingElement>(null);
  const formVisible = Boolean(isFormOpen || bankForNewCard);
  useEffect(() => {
    if (formVisible) formHeading.current?.focus();
  }, [formVisible, bankForNewCard]);

  const accountsQuery = useQuery({
    queryKey: ["accounts"],
    queryFn: getAccounts,
  });

  const createMutation = useMutation({
    mutationFn: createAccount,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["accounts"] });
      queryClient.invalidateQueries({ queryKey: ["overall-balance"] });
      setIsFormOpen(false);
      setBankForNewCard(null);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: AccountFormData }) =>
      updateAccount(id, {
        name: data.name,
        type: data.type,
        linkedBankAccountId: data.type === 4 ? data.linkedBankAccountId || null : null,
        creditLimit: data.type === 4 ? data.creditLimit ?? null : null,
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["accounts"] });
      queryClient.invalidateQueries({ queryKey: ["overall-balance"] });
      setEditingAccount(null);
    },
  });

  const balanceMutation = useMutation({
    mutationFn: ({ account, balance }: { account: Account; balance: number }) =>
      adjustAccountBalance(account.id, balance, account.currentBalance),
    onSuccess: async () => {
      await refreshBalances();
      setAdjustingAccount(null);
    },
    onError: (error) => {
      if (isAxiosError(error) && error.response?.status === 409) {
        return queryClient.invalidateQueries({ queryKey: ["accounts"] });
      }
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteAccount,
    onSuccess: async () => {
      await refreshBalances();
      setDeletingAccount(null);
    },
  });

  function refreshBalances() {
    return Promise.all(["accounts", "overall-balance", "recurrence-agenda"].map((key) =>
      queryClient.invalidateQueries({ queryKey: [key] })));
  }

  function handleCreate(data: AccountFormData) {
    createMutation.mutate({
      name: data.name,
      type: data.type,
      initialBalance: data.type === 4 ? 0 : data.initialBalance ?? 0,
      linkedBankAccountId: data.type === 4 ? data.linkedBankAccountId || null : null,
      creditLimit: data.type === 4 ? data.creditLimit ?? null : null,
      initialUsedCredit: data.type === 4 ? data.initialUsedCredit : undefined,
    });
  }

  function handleUpdate(data: AccountFormData) {
    if (!editingAccount) {
      return;
    }

    updateMutation.mutate({
      id: editingAccount.id,
      data,
    });
  }

  const hasRecurringPayments = isAxiosError<{ code?: string }>(deleteMutation.error)
    && deleteMutation.error.response?.data.code === "account_has_recurring_payments";
  const balanceChanged = isAxiosError(balanceMutation.error) && balanceMutation.error.response?.status === 409;

  const accounts = accountsQuery.data ?? [];

  const banks = accounts.filter((account) => account.type === 1 || account.type === 2);
  const pt = language === "pt-BR";

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold text-slate-950">
            {t.accounts.title}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {t.accounts.description}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingAccount(null);
            setBankForNewCard(null);
            setIsFormOpen((current) => !current);
          }}
          className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-emerald-600 px-4 text-sm font-medium text-white transition hover:bg-emerald-700 sm:w-auto"
        >
          <Plus className="h-4 w-4" />
          {t.accounts.newAccount}
        </button>
      </div>

      {(isFormOpen || bankForNewCard) && (
        <section className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 ref={formHeading} tabIndex={-1} className="mb-4 text-base font-semibold text-slate-950">
            {bankForNewCard ? (pt ? "Adicionar cartão" : "Add card") : t.accounts.createAccount}
          </h2>

          {createMutation.isError && (
            <div className="mb-4">
              <Alert variant="error">
                {getApiErrorMessage(
                  createMutation.error,
                  t.accounts.createError
                )}
              </Alert>
            </div>
          )}

          <AccountForm
            key={bankForNewCard?.id ?? "new"}
            bankAccounts={banks}
            defaultValues={bankForNewCard ? {
              name: pt ? `Cartão ${bankForNewCard.name}` : `${bankForNewCard.name} card`,
              type: 4,
              linkedBankAccountId: bankForNewCard.id,
            } : undefined}
            submitLabel={bankForNewCard ? (pt ? "Salvar cartão" : "Save card") : t.accounts.createAccount}
            isSubmitting={createMutation.isPending}
            onSubmit={handleCreate}
          />
        </section>
      )}

      {editingAccount && (
        <FormDialog
          title={t.accounts.editAccount}
          isSaving={updateMutation.isPending}
          onDismiss={() => setEditingAccount(null)}
        >
          {updateMutation.isError && (
            <div className="mb-4">
              <Alert variant="error">
                {getApiErrorMessage(
                  updateMutation.error,
                  t.accounts.updateError
                )}
              </Alert>
            </div>
          )}

          <AccountForm
            key={editingAccount.id}
            bankAccounts={banks.filter((bank) => bank.id !== editingAccount.id)}
            defaultValues={{
              name: editingAccount.name,
              type: editingAccount.type,
              creditLimit: editingAccount.creditLimit ?? undefined,
              linkedBankAccountId: editingAccount.linkedBankAccountId ?? undefined,
            }}
            submitLabel={t.common.saveChanges}
            isSubmitting={updateMutation.isPending}
            showInitialBalance={false}
            onSubmit={handleUpdate}
          />
        </FormDialog>
      )}

      {adjustingAccount && (
        <FormDialog
          title={adjustingAccount.type === 4 ? t.accounts.adjustCardBalance : t.accounts.adjustBalance}
          isSaving={balanceMutation.isPending}
          onDismiss={() => setAdjustingAccount(null)}
        >
          <AccountBalanceForm
            account={adjustingAccount}
            isSaving={balanceMutation.isPending}
            onSave={(balance) => balanceMutation.mutate({ account: adjustingAccount, balance })}
            error={balanceMutation.isError ? (balanceChanged ? t.accounts.balanceChanged
              : getApiErrorMessage(balanceMutation.error, t.accounts.balanceError)) : undefined}
          />
        </FormDialog>
      )}

      {deletingAccount && (
        <FormDialog
          title={t.accounts.deleteLabel}
          isSaving={deleteMutation.isPending}
          onDismiss={() => setDeletingAccount(null)}
        >
          <div className="space-y-4">
            {hasRecurringPayments ? (
              <>
                <Alert variant="warning">{t.accounts.recurringDeleteWarning}</Alert>
                <Link to="/recurrences" className="inline-flex min-h-11 items-center font-medium text-emerald-700 underline">
                  {t.recurrences.openAgenda}
                </Link>
              </>
            ) : (
              <>
                <p>{t.accounts.confirmDelete(deletingAccount.name)}</p>
                {deleteMutation.isError && <Alert variant="error">
                  {getApiErrorMessage(deleteMutation.error, t.accounts.deleteError)}
                </Alert>}
                <div className="flex flex-wrap gap-2">
                  <button type="button" disabled={deleteMutation.isPending}
                    onClick={() => setDeletingAccount(null)} className="min-h-11 rounded-md border px-4 text-sm">
                    {t.common.cancel}
                  </button>
                  <button type="button" disabled={deleteMutation.isPending}
                    onClick={() => deleteMutation.mutate(deletingAccount.id)}
                    className="min-h-11 rounded-md bg-rose-700 px-4 text-sm font-medium text-white disabled:opacity-60">
                    {t.accounts.deleteLabel}
                  </button>
                </div>
              </>
            )}
          </div>
        </FormDialog>
      )}

      {accountsQuery.isLoading && (
        <p className="text-sm text-slate-500">{t.accounts.loading}</p>
      )}

      {accountsQuery.isError && (
        <Alert variant="error">
          {getApiErrorMessage(accountsQuery.error, t.accounts.loadError)}
        </Alert>
      )}

      {!accountsQuery.isLoading && !accountsQuery.isError && accounts.length === 0 && (
        <EmptyState
          title={t.accounts.emptyTitle}
          description={t.accounts.emptyDescription}
        />
      )}

      {accounts.length > 0 && (
        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {accounts.filter((account) => !account.linkedBankAccountId || !banks.some((bank) => bank.id === account.linkedBankAccountId)).map((account) => (
            <AccountCard
              key={account.id}
              account={account}
              bank={banks.find((bank) => bank.id === account.linkedBankAccountId)}
              linkedCards={accounts.filter((card) => card.linkedBankAccountId === account.id)}
              onAddCard={banks.includes(account) ? () => {
                setEditingAccount(null);
                setIsFormOpen(false);
                setBankForNewCard(account);
              } : undefined}
              onEdit={(selectedAccount) => {
                setIsFormOpen(false);
                setBankForNewCard(null);
                updateMutation.reset();
                setEditingAccount(selectedAccount);
              }}
              onAdjustBalance={(selectedAccount) => {
                balanceMutation.reset();
                setAdjustingAccount(selectedAccount);
              }}
              onDelete={(selectedAccount) => {
                deleteMutation.reset();
                setDeletingAccount(selectedAccount);
              }}
            />
          ))}
        </section>
      )}
    </div>
  );
}
