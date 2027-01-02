import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { RotateCcw } from 'lucide-react';
import { getToken } from './session';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

interface TrashProps {
  /** With false when the site did not take the change. */
  onRestored: (refreshed: boolean) => void;
  onLogOut: (reason: string) => void;
}

interface Deleted {
  id: string;
  title: string;
  restorableUntil: string;
}

export function Trash({ onRestored, onLogOut }: TrashProps) {
  const queryClient = useQueryClient();

  const ask = async (path: string, method = 'GET') => {
    const res = await fetch(`${API_URL}/api/trash${path}`, {
      method,
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    if (res.status === 401) onLogOut('Your login has ended. Log in again.');
    // Of one property, not of the list.
    if (path && res.status === 404) {
      throw new Error(
        'This property is no longer in the trash: it was already restored, or its 30 days are over.',
      );
    }
    if (!res.ok) throw new Error('The trash did not answer. Try again.');
    return res.json();
  };

  const { data: properties, error } = useQuery({
    queryKey: ['trash'],
    queryFn: (): Promise<Deleted[]> => ask(''),
  });
  const restore = useMutation({
    mutationFn: (id: string) => ask(`/${id}/restore`, 'POST'),
    onSuccess: ({ refreshed }) => onRestored(refreshed),
    // Also after a failure: it may be restored or erased by now.
    onSettled: () => queryClient.invalidateQueries(),
  });
  const failure = restore.error ?? error;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-bold text-gray-900">Trash</h1>
          <p className="text-sm text-gray-500 mt-1">
            Deleted properties can be restored for 30 days.
          </p>
        </div>
      </header>
      <main className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        {failure && (
          <p role="alert" className="text-red-600 mb-4">
            {failure.message}
          </p>
        )}
        {!properties && !error && <p className="text-gray-500">Loading...</p>}
        {properties?.length === 0 && (
          <p className="text-gray-500">The trash is empty.</p>
        )}
        <ul className="space-y-4">
          {properties?.map(({ id, title, restorableUntil }) => (
            <li
              key={id}
              className="bg-white shadow rounded-lg p-5 flex items-center justify-between gap-4"
            >
              <div className="min-w-0">
                <p className="font-medium text-gray-900 break-words">{title}</p>
                <p className="text-sm text-gray-500">
                  Can be restored until{' '}
                  {new Date(restorableUntil).toLocaleString()}
                </p>
              </div>
              <button
                onClick={() => restore.mutate(id)}
                disabled={restore.isPending}
                className="text-indigo-600 hover:text-indigo-900 disabled:opacity-50 flex items-center gap-1 text-sm font-medium"
              >
                <RotateCcw size={16} />
                Restore
              </button>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
