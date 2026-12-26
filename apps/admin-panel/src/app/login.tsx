import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { logIn } from './session';

interface LoginProps {
  notice: string;
  onLogin: () => void;
}

export function Login({ notice, onLogin }: LoginProps) {
  const [password, setPassword] = useState('');
  const mutation = useMutation({ mutationFn: logIn, onSuccess: onLogin });
  const message = mutation.error?.message ?? notice;

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          mutation.mutate(password);
        }}
        className="bg-white rounded-lg shadow w-full max-w-sm p-6 m-4 space-y-4"
      >
        <h1 className="text-xl font-bold text-gray-900">Admin Panel</h1>
        <div>
          <label
            htmlFor="password"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            Password
          </label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        {message && (
          <p role="alert" className="text-red-600 text-sm">
            {message}
          </p>
        )}
        <button
          type="submit"
          disabled={mutation.isPending}
          className="w-full px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50"
        >
          Log in
        </button>
      </form>
    </div>
  );
}
