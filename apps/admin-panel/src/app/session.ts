const KEY = 'admin-token';
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

// sessionStorage: closing the tab ends the login in this browser.
export function getToken(): string | null {
  const token = sessionStorage.getItem(KEY);
  // A token opens with the time it ends at; the API checks that time too.
  return token && Number(token.split('.')[0]) > Date.now() ? token : null;
}
export const forgetToken = () => sessionStorage.removeItem(KEY);

export async function logIn(password: string): Promise<void> {
  const res = await fetch(`${API_URL}/api/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  });
  const body = await res.json();
  if (!res.ok) throw new Error(body.message);
  sessionStorage.setItem(KEY, body.token);
}
