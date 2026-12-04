import axios from "axios";

type ApiErrorResponse = {
  message?: string;
  title?: string;
  errors?: { message: string }[] | Record<string, string[]>;
};

export function getApiErrorMessage(
  error: unknown,
  fallbackMessage: string,
  networkMessage = fallbackMessage,
) {
  if (!axios.isAxiosError<ApiErrorResponse>(error)) {
    return fallbackMessage;
  }

  if (!error.response && error.code === axios.AxiosError.ERR_NETWORK) {
    return networkMessage;
  }

  if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
    return typeof document !== "undefined" && document.documentElement.lang.startsWith("en")
      ? "The server took too long to respond. Refresh to check whether your action was completed."
      : "O servidor demorou a responder. Atualize a página para conferir se a ação foi concluída.";
  }

  const status = error.response?.status;
  const pt = typeof document === "undefined" || !document.documentElement.lang.startsWith("en");
  if (status === 403) return pt ? "Você não tem permissão para esta ação. Confira a conta em uso."
    : "You do not have permission for this action. Check the account you are using.";
  if (status === 429) return pt ? "Muitas tentativas em pouco tempo. Aguarde um momento e tente novamente."
    : "Too many attempts. Wait a moment and try again.";
  if (status && status >= 500) return fallbackMessage;

  const data = error.response?.data;

  const errors = data?.errors;
  const firstValidationError = Array.isArray(errors)
    ? errors[0]?.message
    : Object.values(errors ?? {}).flat()[0];

  if (firstValidationError) {
    return firstValidationError;
  }

  if (data?.message) {
    return data.message;
  }

  return fallbackMessage;
}
