import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { getToken } from './session';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

interface DeleteDialogProps {
  heading: string;
  /** What to delete, after /api/. */
  path: string;
  onClose: () => void;
  /** With false when the site did not take the change. */
  onDeleted?: (refreshed: boolean) => void;
  onLogOut: (reason: string) => void;
  children: ReactNode;
}

/**
 * Asks before deleting. A property with inquiries takes a second question: the
 * API refuses the first request and says how many there are.
 */
export function DeleteDialog(props: DeleteDialogProps) {
  const queryClient = useQueryClient();
  // Resolves to the number of inquiries to agree to, null when it is deleted.
  const mutation = useMutation({
    mutationFn: async (agreed: number): Promise<number | null> => {
      const res = await fetch(
        `${API_URL}/api/${props.path}?inquiries=${agreed}`,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${getToken()}` },
        },
      );
      if (res.status === 401) {
        props.onLogOut(
          'Your login has ended. Log in again: nothing was deleted.',
        );
      }
      if (res.status === 409) return (await res.json()).inquiries;
      // 404: it is gone already, from another window.
      if (res.status === 404) return null;
      if (!res.ok) throw new Error('Failed to delete');
      props.onDeleted?.((await res.json()).refreshed);
      return null;
    },
    onSuccess: async (inquiries) => {
      if (inquiries !== null) return;
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['properties'] }),
        queryClient.invalidateQueries({ queryKey: ['inquiries'] }),
      ]);
      props.onClose();
    },
  });
  const inquiries = mutation.data ?? 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-heading"
        aria-describedby="delete-text"
        className="bg-white rounded-lg shadow-xl w-full max-w-md p-6"
      >
        <h3 id="delete-heading" className="text-xl font-bold text-gray-900">
          {props.heading}
        </h3>
        <div id="delete-text" className="mt-2 text-sm text-gray-600">
          <p className="break-words">{props.children}</p>
          <p className="mt-2">This cannot be undone.</p>
          {inquiries > 0 && (
            <p role="alert" className="mt-2 font-medium text-red-600">
              It has inquiries from visitors: {inquiries}. They will be deleted
              with it.
            </p>
          )}
          {mutation.data === 0 && (
            <p role="alert" className="mt-2 font-medium">
              Its inquiries are gone by now. Nothing is deleted yet.
            </p>
          )}
        </div>
        {mutation.error && (
          <p role="alert" className="mt-2 text-sm text-red-600">
            {mutation.error.message}
          </p>
        )}
        <div className="flex justify-end gap-3 pt-6">
          <button
            autoFocus
            onClick={props.onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            onClick={() => mutation.mutate(inquiries)}
            disabled={mutation.isPending}
            className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700 disabled:opacity-50"
          >
            {inquiries > 0 ? 'Delete with the inquiries' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  );
}
