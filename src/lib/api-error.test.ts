import { AxiosError, AxiosHeaders } from "axios";
import { expect, test } from "vitest";
import { getApiErrorMessage } from "./api-error";

test("uses the unavailable API message for a network failure", () => {
  expect(getApiErrorMessage(
    new AxiosError("Connection refused", AxiosError.ERR_NETWORK),
    "Invalid credentials",
    "API unavailable",
  )).toBe("API unavailable");
});

test("does not expose server failure details in a message to the user", () => {
  const error = new AxiosError("Request failed", undefined, undefined, undefined, {
    status: 500, statusText: "Internal Server Error", data: { message: "Internal connection failure" },
    headers: {}, config: { headers: new AxiosHeaders() },
  });
  expect(getApiErrorMessage(error, "Não foi possível concluir. Tente novamente.")).toBe("Não foi possível concluir. Tente novamente.");
});
