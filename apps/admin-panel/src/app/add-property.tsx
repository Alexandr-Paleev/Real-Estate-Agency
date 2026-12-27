import { zodResolver } from '@hookform/resolvers/zod';
import {
  newPropertySchema,
  type NewPropertyFormData,
} from '@real-estate-agency/db';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { getToken } from './session';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const INPUT =
  'mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm font-normal focus:outline-none focus:ring-2 focus:ring-blue-500';

interface AddPropertyProps {
  onClose: () => void;
  onLogOut: (reason: string) => void;
}

export function AddProperty({ onClose, onLogOut }: AddPropertyProps) {
  const queryClient = useQueryClient();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<NewPropertyFormData>({
    resolver: zodResolver(newPropertySchema),
    defaultValues: { type: 'VILLA' },
  });

  const mutation = useMutation({
    mutationFn: async (data: NewPropertyFormData) => {
      const res = await fetch(`${API_URL}/api/properties`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify(data),
      });
      if (res.status === 401) {
        onLogOut('Your login has ended. Log in again: nothing was added.');
      }
      if (!res.ok) throw new Error('Failed to add the property');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['properties'] });
      onClose();
    },
  });

  const text = (
    label: string,
    name: `title.${'EN' | 'RU' | 'TH'}` | 'imageUrl',
    error?: string,
  ) => (
    <label className="block text-sm font-medium text-gray-700">
      {label}
      <input type="text" {...register(name)} className={INPUT} />
      <FieldError message={error} />
    </label>
  );
  const longText = (label: string, lang: 'EN' | 'RU' | 'TH') => (
    <label className="block text-sm font-medium text-gray-700">
      {label}
      <textarea
        rows={2}
        {...register(`description.${lang}`)}
        className={INPUT}
      />
      <FieldError message={errors.description?.[lang]?.message} />
    </label>
  );
  const number = (label: string, name: 'price' | 'lat' | 'lng') => (
    <label className="block text-sm font-medium text-gray-700">
      {label}
      <input
        type="number"
        step="any"
        {...register(name, { valueAsNumber: true })}
        className={INPUT}
      />
      <FieldError message={errors[name] && 'Enter a valid number'} />
    </label>
  );

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-property"
        className="bg-white rounded-lg shadow-xl max-w-2xl mx-auto my-8 p-6"
      >
        <h3 id="add-property" className="text-xl font-bold text-gray-900 mb-1">
          Add Property
        </h3>
        <p className="text-sm text-gray-500 mb-6">
          Where Russian or Thai is empty, the site shows the English text.
        </p>

        <form
          noValidate
          onSubmit={handleSubmit((data) => mutation.mutate(data))}
          className="space-y-4"
        >
          {text('Title (EN)', 'title.EN', errors.title?.EN?.message)}
          {text('Title (RU), optional', 'title.RU', errors.title?.RU?.message)}
          {text('Title (TH), optional', 'title.TH', errors.title?.TH?.message)}
          {longText('Description (EN)', 'EN')}
          {longText('Description (RU), optional', 'RU')}
          {longText('Description (TH), optional', 'TH')}

          <div className="grid grid-cols-2 gap-4">
            <label className="block text-sm font-medium text-gray-700">
              Type
              <select {...register('type')} className={INPUT}>
                <option value="VILLA">Villa</option>
                <option value="CONDO">Condo</option>
              </select>
            </label>
            {number('Price (THB)', 'price')}
            {number('Latitude, about 7.9 in Phuket', 'lat')}
            {number('Longitude, about 98.3 in Phuket', 'lng')}
          </div>

          {text(
            'Photo address, https://...',
            'imageUrl',
            errors.imageUrl?.message,
          )}

          {mutation.error && (
            <p role="alert" className="text-red-600 text-sm">
              {mutation.error.message}
            </p>
          )}

          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={mutation.isPending}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50"
            >
              {mutation.isPending ? 'Adding...' : 'Add'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <span className="block text-red-500 text-xs font-normal mt-1">
      {message}
    </span>
  );
}
