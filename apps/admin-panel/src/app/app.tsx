import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Edit, LogOut, Plus, X, Save } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { propertySchema, type PropertyFormData } from '@real-estate-agency/db';
import { AddProperty } from './add-property';
import { Login } from './login';
import { forgetToken, getToken } from './session';
import { Inquiries } from './inquiries';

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

class LoginEndedError extends Error {}

const updateProperty = async (data: {
  id: string;
  title: string;
  price: number;
}) => {
  const res = await fetch(`${API_URL}/api/properties/${data.id}?lang=EN`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${getToken()}`,
    },
    body: JSON.stringify({ title: data.title, price: data.price }),
  });
  if (res.status === 401) throw new LoginEndedError();
  if (!res.ok) {
    throw new Error('Failed to update property');
  }
  return res.json();
};

export function App() {
  const queryClient = useQueryClient();
  const [view, setView] = useState<'Properties' | 'Inquiries'>('Properties');
  const [loggedIn, setLoggedIn] = useState(() => getToken() !== null);
  const [notice, setNotice] = useState('');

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
        {(['Properties', 'Inquiries'] as const).map((name) => (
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
      {view === 'Properties' ? (
        <Properties onLogOut={logOut} />
      ) : (
        <Inquiries onLogOut={logOut} />
      )}
    </>
  );
}

function Properties({ onLogOut }: { onLogOut: (reason: string) => void }) {
  const queryClient = useQueryClient();
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(
    null,
  );
  const [isEditing, setIsEditing] = useState(false);
  const [isAdding, setIsAdding] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PropertyFormData>({
    resolver: zodResolver(propertySchema),
  });

  const {
    data: properties,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['properties'],
    queryFn: fetchProperties,
  });

  const mutation = useMutation({
    mutationFn: updateProperty,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['properties'] });
      setIsEditing(false);
      setSelectedProperty(null);
      reset();
    },
    onError: (error) => {
      if (error instanceof LoginEndedError) {
        onLogOut('Your login has ended. Log in again: the edit was not saved.');
      }
    },
  });

  const handleEditClick = (property: Property) => {
    mutation.reset();
    setSelectedProperty(property);
    reset({
      title: property.title,
      price: property.price,
    });
    setIsEditing(true);
  };

  const onSubmit = (data: PropertyFormData) => {
    if (selectedProperty) {
      mutation.mutate({
        id: selectedProperty.id,
        title: data.title,
        price: data.price,
      });
    }
  };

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
          <div className="bg-white shadow overflow-hidden sm:rounded-lg">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    ID
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Title
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Price (THB)
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {properties?.map((property) => (
                  <tr key={property.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {property.id}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {property.title}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Intl.NumberFormat('th-TH', {
                        style: 'currency',
                        currency: 'THB',
                        minimumFractionDigits: 0,
                      }).format(property.price)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                        {property.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <button
                        onClick={() => handleEditClick(property)}
                        className="text-indigo-600 hover:text-indigo-900 flex items-center justify-end gap-1 ml-auto"
                      >
                        <Edit size={16} />
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {isAdding && (
        <AddProperty onClose={() => setIsAdding(false)} onLogOut={onLogOut} />
      )}

      {isEditing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6 m-4">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-gray-900">
                Edit Property #{selectedProperty?.id}
              </h3>
              <button
                onClick={() => setIsEditing(false)}
                className="text-gray-400 hover:text-gray-500"
              >
                <X size={24} />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Title (EN)
                </label>
                <input
                  type="text"
                  {...register('title')}
                  className={`w-full rounded-md border ${errors.title ? 'border-red-500' : 'border-gray-300'} px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500`}
                />
                {errors.title && (
                  <span className="text-red-500 text-xs mt-1">
                    {errors.title.message}
                  </span>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Price (THB)
                </label>
                <input
                  type="number"
                  {...register('price', { valueAsNumber: true })}
                  className={`w-full rounded-md border ${errors.price ? 'border-red-500' : 'border-gray-300'} px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500`}
                />
                {errors.price && (
                  <span className="text-red-500 text-xs mt-1">
                    {errors.price.message}
                  </span>
                )}
              </div>

              {mutation.error && (
                <p role="alert" className="text-red-600 text-sm">
                  {mutation.error.message}
                </p>
              )}

              <div className="mt-8 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={mutation.isPending}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 flex items-center gap-2 disabled:opacity-50"
                >
                  {mutation.isPending ? (
                    'Saving...'
                  ) : (
                    <>
                      <Save size={16} />
                      Save Changes
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
