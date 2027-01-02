import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { LogOut, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { DeleteDialog } from './delete-dialog';
import { getToken } from './session';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

interface Inquiry {
  id: string;
  name: string;
  contact: string;
  message: string;
  createdAt: string;
  handled: boolean;
  propertyTitle: string;
}

interface InquiriesProps {
  onLogOut: (reason: string) => void;
}

export function Inquiries({ onLogOut }: InquiriesProps) {
  const { data: inquiries, error } = useQuery({
    queryKey: ['inquiries'],
    queryFn: async (): Promise<Inquiry[]> => {
      const res = await fetch(`${API_URL}/api/inquiries`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (res.status === 401) onLogOut('Your login has ended. Log in again.');
      if (!res.ok) throw new Error('Failed to load the inquiries');
      return res.json();
    },
  });

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Inquiries</h1>
            <p className="text-sm text-gray-500 mt-1">
              The newest first, up to 200.
            </p>
          </div>
          <button
            onClick={() => onLogOut('')}
            className="text-gray-600 hover:text-gray-900 px-2 py-2 flex items-center gap-2"
          >
            <LogOut size={20} />
            Log out
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        {error && (
          <p role="alert" className="text-red-600 mb-4">
            {error.message}
          </p>
        )}
        {!inquiries && !error && <p className="text-gray-500">Loading...</p>}
        {inquiries?.length === 0 && (
          <p className="text-gray-500">No inquiries yet.</p>
        )}
        <ul className="space-y-4">
          {inquiries?.map((inquiry) => (
            <InquiryCard
              key={inquiry.id}
              inquiry={inquiry}
              onLogOut={onLogOut}
            />
          ))}
        </ul>
      </main>
    </div>
  );
}

function InquiryCard({
  inquiry,
  onLogOut,
}: InquiriesProps & { inquiry: Inquiry }) {
  const queryClient = useQueryClient();
  const [isDeleting, setIsDeleting] = useState(false);
  const mutation = useMutation({
    mutationFn: async (handled: boolean) => {
      const res = await fetch(`${API_URL}/api/inquiries/${inquiry.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({ handled }),
      });
      if (res.status === 401) {
        onLogOut('Your login has ended. Log in again: the mark was not saved.');
      }
      if (!res.ok) throw new Error('Failed to save the mark');
    },
    // Returned: the mutation is pending until the list is read again.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['inquiries'] }),
  });
  const handled = mutation.isPending ? mutation.variables : inquiry.handled;

  return (
    <li
      className={`shadow rounded-lg p-5 ${handled ? 'bg-gray-100' : 'bg-white'}`}
    >
      <div className={handled ? 'opacity-60' : undefined}>
        <div className="flex flex-wrap justify-between gap-x-4 text-sm text-gray-500">
          <span>{inquiry.propertyTitle}</span>
          <time dateTime={inquiry.createdAt}>
            {new Date(inquiry.createdAt).toLocaleString()}
          </time>
        </div>
        <p className="mt-2 font-medium text-gray-900 break-words">
          {inquiry.name}
        </p>
        <p className="text-gray-900 break-words">{inquiry.contact}</p>
        {inquiry.message && (
          <p className="mt-2 text-gray-600 whitespace-pre-wrap break-words">
            {inquiry.message}
          </p>
        )}
      </div>
      <div className="mt-3 flex justify-between text-sm">
        <label className="inline-flex items-center gap-2 text-gray-700">
          <input
            type="checkbox"
            checked={handled}
            disabled={mutation.isPending}
            onChange={(event) => mutation.mutate(event.target.checked)}
          />
          Handled
        </label>
        <button
          onClick={() => setIsDeleting(true)}
          className="text-red-600 hover:text-red-900 flex items-center gap-1"
        >
          <Trash2 size={16} />
          Delete
        </button>
      </div>
      {mutation.error && (
        <p role="alert" className="text-red-600 text-sm">
          {mutation.error.message}
        </p>
      )}
      {isDeleting && (
        <DeleteDialog
          heading="Delete the inquiry?"
          path={`inquiries/${inquiry.id}`}
          onClose={() => setIsDeleting(false)}
          onLogOut={onLogOut}
        >
          From {inquiry.name}, {inquiry.contact}. This cannot be undone.
        </DeleteDialog>
      )}
    </li>
  );
}
