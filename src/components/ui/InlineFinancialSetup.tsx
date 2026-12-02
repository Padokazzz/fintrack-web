import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { createAccount } from "../../features/accounts/accounts-service";
import { createCategory } from "../../features/categories/categories-service";
import type { TransactionType } from "../../features/categories/types";
import { useLanguage } from "../../lib/i18n/useLanguage";
import { Alert } from "./Alert";

type PaymentAccountType = 1 | 3 | 4;

type Props =
  | { kind: "account"; accountType?: PaymentAccountType; compact?: boolean; onCreated: (id: string) => void }
  | { kind: "category"; type: TransactionType; suggestion?: string; onCreated: (id: string) => void };

export function InlineFinancialSetup(props: Props) {
  const { language, t } = useLanguage();
  const pt = language === "pt-BR";
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [showChoices, setShowChoices] = useState(false);
  const [accountType, setAccountType] = useState<PaymentAccountType | null>(null);
  const [name, setName] = useState("");
  const [balance, setBalance] = useState("");
  const balanceIsValid = balance === "" || /^\d{1,16}(?:[.,]\d{1,2})?$/.test(balance);
  const isAccount = props.kind === "account";
  const fixedAccountType = props.kind === "account" ? props.accountType : undefined;
  const selectedType = accountType ?? fixedAccountType;
  const isWallet = selectedType === 3;
  const isCard = selectedType === 4;
  const canSave = name.trim().length >= 2 && (!isAccount || isCard || balanceIsValid);
  const mutation = useMutation({
    mutationFn: async (): Promise<{ id: string }> => props.kind === "account"
      ? createAccount({
          name: name.trim(),
          type: selectedType ?? 1,
          initialBalance: isCard ? 0 : Number(balance.replace(",", ".")),
        })
      : createCategory({ name: name.trim(), type: props.type }),
    onSuccess: async (item) => {
      await queryClient.invalidateQueries({ queryKey: [isAccount ? "accounts" : "categories"] });
      if (isAccount) await queryClient.invalidateQueries({ queryKey: ["overall-balance"] });
      props.onCreated(item.id);
      close();
      setShowChoices(false);
    },
  });
  const label = isCard ? (pt ? "Cadastrar cartão" : "Add credit card")
    : isWallet ? (pt ? "Criar carteira" : "Add cash wallet")
    : isAccount ? (pt ? "Criar conta bancária" : "Add bank account")
    : (pt ? "Criar categoria" : "Add category");

  function close() {
    setOpen(false);
    setAccountType(null);
  }

  function openForm(type?: PaymentAccountType) {
    mutation.reset();
    setBalance("");
    setAccountType(type ?? null);
    setName(props.kind === "category" ? props.suggestion ?? "" : type === 3 ? (pt ? "Carteira" : "Cash wallet") : "");
    setOpen(true);
  }

  if (!open && props.kind === "account" && !fixedAccountType) {
    const options = [
      { type: 1, text: pt ? "Nova conta bancária" : "New bank account" },
      { type: 4, text: pt ? "Novo cartão de crédito" : "New credit card" },
      { type: 3, text: pt ? "Nova carteira em dinheiro" : "New cash wallet" },
    ] as const;

    return (
      <div className="mt-2">
        {props.compact && (
          <button type="button" aria-expanded={showChoices} onClick={() => setShowChoices((visible) => !visible)}
            className="min-h-11 text-left text-sm font-medium text-emerald-700 underline underline-offset-2">
            {pt ? "Cadastrar conta, cartão ou carteira" : "Add an account, card, or wallet"}
          </button>
        )}
        {(!props.compact || showChoices) && <div className="flex flex-wrap gap-2">
          {options.map(({ type, text }) => (
            <button key={type} type="button"
              className="min-h-11 rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
              onClick={() => openForm(type)}>{text}</button>
          ))}
        </div>}
      </div>
    );
  }

  if (!open) return (
    <button type="button" className="min-h-11 text-sm font-medium text-emerald-700 underline"
      onClick={() => openForm(fixedAccountType)}>{label}</button>
  );

  return (
    <div className="mt-1 grid gap-2 rounded-md border border-slate-200 p-3">
      <label className="grid gap-1 text-sm">
        {isCard ? (pt ? "Nome do cartão" : "Card name") : isWallet ? (pt ? "Nome da carteira" : "Wallet name") : isAccount ? (pt ? "Nome do banco ou da conta" : "Bank or account name") : (pt ? "Nome da categoria" : "Category name")}
        <input placeholder={isCard ? t.placeholders.cardName : isWallet ? t.placeholders.walletName : isAccount ? t.placeholders.accountName : t.placeholders.categoryName} value={name} onChange={(event) => setName(event.target.value)} maxLength={80}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;
            event.preventDefault();
            if (canSave && !mutation.isPending) mutation.mutate();
          }} className="min-h-11 rounded-md border px-2" />
      </label>
      {isCard && <p className="text-sm text-slate-500">{pt ? "Você pode cadastrar o cartão agora e vincular uma conta bancária depois." : "Add the card now and link a bank account later."}</p>}
      {isAccount && !isCard && <label className="grid gap-1 text-sm">
        {pt ? "Saldo atual (opcional)" : "Current balance (optional)"}
        <input value={balance} onChange={(event) => setBalance(event.target.value)} inputMode="decimal"
          aria-invalid={!balanceIsValid} placeholder={t.placeholders.balance} className="min-h-11 rounded-md border px-2" />
        {!balanceIsValid && <span>{pt ? "Use um valor positivo com até duas casas decimais." : "Enter a positive amount with up to two decimal places."}</span>}
      </label>}
      {mutation.isError && <Alert variant="error">{pt ? "Não foi possível salvar. Confira o nome e tente novamente." : "Could not save. Check the name and try again."}</Alert>}
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={!canSave || mutation.isPending} onClick={() => mutation.mutate()} className="min-h-11 rounded-md bg-emerald-700 px-3 text-sm text-white disabled:opacity-60">{label}</button>
        <button type="button" disabled={mutation.isPending} onClick={close} className="min-h-11 px-2 text-sm">{pt ? "Cancelar" : "Cancel"}</button>
      </div>
    </div>
  );
}
