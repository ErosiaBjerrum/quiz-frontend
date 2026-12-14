import { API_URL } from "./backendConfig";

export function expiresSoon(token) {
  try {
    const encoded = token.split(".")[1].replaceAll("-", "+").replaceAll("_", "/");
    const { exp } = JSON.parse(atob(encoded));
    return !Number.isFinite(exp) || exp * 1000 <= Date.now() + 5_000;
  } catch {
    return true;
  }
}

export function postAuth(endpoint, body) {
  async function send() {
    try {
      const response = await fetch(`${API_URL}/auth/${endpoint}`, {
        method: "POST",
        credentials: "include",
        headers: { "Accept": "application/json", "Content-Type": "application/json", "X-BornQuiz-Auth": "1" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(10_000),
      });
      return { status: response.status, data: await response.json().catch(() => null) };
    } catch {
      return { status: 0 };
    }
  }

  return navigator.locks ? navigator.locks.request("bornquiz-auth", send) : send();
}
