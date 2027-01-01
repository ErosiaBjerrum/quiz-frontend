import { API_URL } from "../backendConfig";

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
  return requestAuth(endpoint, "POST", body);
}

export async function refreshAuthSession(expectedUserId) {
  const response = await postAuth("refresh");
  if (response.status !== 200) return response;
  const { token, user } = response.data ?? {};
  if (!token || user?.id == null) return { status: 0 };
  if (expectedUserId !== undefined && user.id !== expectedUserId) {
    return { status: 409, data: { title: "En anden konto er nu logget ind. Genindlæs siden, før du fortsætter." } };
  }
  return response;
}

export async function restoreSession() {
  const response = await refreshAuthSession();
  return response.status === 0 || response.status >= 500 ? refreshAuthSession() : response;
}

export function requestAuth(endpoint, method, body, token) {
  async function send() {
    try {
      const response = await fetch(`${API_URL}/auth/${endpoint}`, {
        method,
        credentials: "include",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          "X-BornQuiz-Auth": "1",
          ...(token && { Authorization: `Bearer ${token}` }),
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(10_000),
      });
      return { status: response.status, data: await response.json().catch(() => null) };
    } catch {
      return { status: 0 };
    }
  }

  return method !== "PATCH" && navigator.locks ? navigator.locks.request("bornquiz-auth", send) : send();
}
