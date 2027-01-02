import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Edit, LogOut, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { AddProperty } from './add-property';
import { DeleteDialog } from './delete-dialog';
import { EditProperty } from './edit-property';
import { Login } from './login';
import { forgetToken, getToken } from './session';
import { Inquiries } from './inquiries';
import { Trash } from './trash';

interface Property {
  id: string;
  title: string;
  price: number;
  status: string;
  type: string;
}

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const fetchProperties = async (): Promise<Property[]> => {
  const res = await fetch(`${API_URL}/api/properties?lang=EN`);
  if (!res.ok) {
    throw new Error('Network response was not ok');
  }
  return res.json();
};

const VIEWS = ['Properties', 'Inquiries', 'Trash'] as const;

export function App() {
  const queryClient = useQueryClient();
  const [view, setView] = useState<(typeof VIEWS)[number]>('Properties');
  const [loggedIn, setLoggedIn] = useState(() => getToken() !== null);
  const [notice, setNotice] = useState('');
  // Of the last change.
  const [refreshed, setRefreshed] = useState(true);

  const logOut = (reason: string) => {
    forgetToken();
    // Visitors' contacts must not stay in memory for the next person here.
    queryClient.removeQueries({ queryKey: ['inquiries'] });
    setNotice(reason);
    setLoggedIn(false);
  };

  // Closes a panel left open. Not one long timeout: it stops while a laptop
  // sleeps.
  useEffect(() => {
    if (!loggedIn) return;
    const timer = setInterval(() => {
      if (!getToken()) logOut('Your login has ended. Log in again.');
    }, 5000);
    return () => clearInterval(timer);
  });

  if (!loggedIn) {
    return <Login notice={notice} onLogin={() => setLoggedIn(true)} />;
  }
  return (
    <>
      <nav className="bg-gray-900 px-4 sm:px-6 lg:px-8 flex gap-2">
        {VIEWS.map((name) => (
          <button
            key={name}
            onClick={() => setView(name)}
            aria-current={view === name ? 'page' : undefined}
            className={`px-3 py-3 text-sm font-medium border-b-2 ${view === name ? 'border-white text-white' : 'border-transparent text-gray-300 hover:text-white'}`}
          >
            {name}
          </button>
        ))}
      </nav>
      {/* Not falsy: an API older than this panel does not say it. */}
      {refreshed === false && (
        <p role="alert" className="bg-amber-100 p-4 text-sm text-amber-900">
          Saved. The site did not refresh: it can show the old data for about an
          hour.
        </p>
      )}
      {view === 'Properties' && (
        <Properties onSaved={setRefreshed} onLogOut={logOut} />
      )}
      {view === 'Inquiries' && <Inquiries onLogOut={logOut} />}
      {view === 'Trash' && (
        <Trash onRestored={setRefreshed} onLogOut={logOut} />
      )}
    </>
  );
}

interface PropertiesProps {
  /** With false when the site did not take the change. */
  onSaved: (refreshed: boolean) => void;
  onLogOut: (reason: string) => void;
}

function Properties({ onSaved, onLogOut }: PropertiesProps) {
  const [editedId, setEditedId] = useState<string | null>(null);
  const [deleted, setDeleted] = useState<Property | null>(null);
  const [isAdding, setIsAdding] = useState(false);

  const {
    data: properties,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['properties'],
    queryFn: fetchProperties,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen text-red-600">
        Error: {error.message}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 relative">
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8 flex justify-between items-center">
          <h1 className="text-3xl font-bold text-gray-900">Admin Panel</h1>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsAdding(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md flex items-center gap-2"
            >
              <Plus size={20} />
              Add Property
            </button>
            <button
              onClick={() => onLogOut('')}
              className="text-gray-600 hover:text-gray-900 px-2 py-2 flex items-center gap-2"
            >
              <LogOut size={20} />
              Log out
            </button>
          </div>
        </div>
      </header>
      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <div className="bg-white shadow overflow-x-auto sm:rounded-lg">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Title
                  </th>
                  <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Price (THB)
                  </th>
                  <th className="px-3 sm:px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {properties?.map((property) => (
                  <tr key={property.id} className="hover:bg-gray-50">
                    <td className="px-3 sm:px-6 py-4 text-sm font-medium text-gray-900">
                      {property.title}
                      <span
                        className={`mt-1 px-2 w-fit block text-xs leading-5 font-semibold rounded-full ${property.status === 'SOLD' ? 'bg-gray-200 text-gray-700' : 'bg-green-100 text-green-800'}`}
                      >
                        {property.status}
                      </span>
                    </td>
                    <td className="px-3 sm:px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Intl.NumberFormat('th-TH', {
                        style: 'currency',
                        currency: 'THB',
                        minimumFractionDigits: 0,
                      }).format(property.price)}
                    </td>
                    <td className="px-3 sm:px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex flex-col sm:flex-row sm:justify-end gap-4">
                        <button
                          onClick={() => setEditedId(property.id)}
                          className="text-indigo-600 hover:text-indigo-900 flex items-center gap-1"
                        >
                          <Edit size={16} />
                          Edit
                        </button>
                        <button
                          onClick={() => setDeleted(property)}
                          className="text-red-600 hover:text-red-900 flex items-center gap-1"
                        >
                          <Trash2 size={16} />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {isAdding && (
        <AddProperty
          onClose={() => setIsAdding(false)}
          onSaved={onSaved}
          onLogOut={onLogOut}
        />
      )}

      {editedId && (
        <EditProperty
          id={editedId}
          onClose={() => setEditedId(null)}
          onSaved={onSaved}
          onLogOut={onLogOut}
        />
      )}

      {deleted && (
        <DeleteDialog
          heading="Delete the property?"
          path={`properties/${deleted.id}`}
          onClose={() => setDeleted(null)}
          onDeleted={onSaved}
          onLogOut={onLogOut}
        >
          {deleted.title} leaves the site and goes to the trash. It can be
          restored for 30 days, then it is erased with its photos and inquiries.
        </DeleteDialog>
      )}
    </div>
  );
}

export default App;
