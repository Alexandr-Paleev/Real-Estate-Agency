import { zodResolver } from '@hookform/resolvers/zod';
import {
  editPropertySchema,
  type EditPropertyFormData,
} from '@real-estate-agency/db';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FormProvider, useForm } from 'react-hook-form';
import { z } from 'zod';
import { Modal } from './modal';
import { PhotoUpload } from './photo-upload';
import { FieldError, INPUT, LABEL, PropertyDialog } from './property-dialog';
import { getToken } from './session';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const toLines = (text: string) =>
  text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

// The form keeps the photos as one text, an address on each line.
const formSchema = editPropertySchema.extend({
  images: z.string().transform(toLines).pipe(editPropertySchema.shape.images),
});

interface EditPropertyProps {
  id: string;
  onClose: () => void;
  /** With false when the site did not take the change. */
  onSaved: (refreshed: boolean) => void;
  onLogOut: (reason: string) => void;
}

export function EditProperty(props: EditPropertyProps) {
  const { id, onClose, onLogOut } = props;
  const { data, error } = useQuery({
    queryKey: ['property', id],
    // Read afresh at each opening, and not again under an open form.
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    queryFn: async (): Promise<EditPropertyFormData> => {
      const res = await fetch(`${API_URL}/api/properties/${id}/edit`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (res.status === 401) onLogOut('Your login has ended. Log in again.');
      if (!res.ok) throw new Error('Failed to load the property');
      return res.json();
    },
  });

  if (data) return <EditForm {...props} property={data} />;
  return (
    <Modal
      aria-label="Edit Property"
      onEscape={onClose}
      className="flex items-center justify-center"
    >
      <div className="bg-white rounded-lg shadow-xl p-6 flex items-center gap-4">
        {error ? (
          <p role="alert" className="text-red-600">
            {error.message}
          </p>
        ) : (
          <p className="text-gray-500">Loading...</p>
        )}
        <button onClick={onClose} className="text-sm text-gray-700">
          Close
        </button>
      </div>
    </Modal>
  );
}

function EditForm({
  id,
  property,
  onClose,
  onSaved,
  onLogOut,
}: EditPropertyProps & { property: EditPropertyFormData }) {
  const queryClient = useQueryClient();
  const form = useForm<
    z.input<typeof formSchema>,
    unknown,
    EditPropertyFormData
  >({
    resolver: zodResolver(formSchema),
    defaultValues: { ...property, images: property.images.join('\n') },
  });

  const photos = toLines(form.watch('images'));
  const setPhotos = (lines: string[]) =>
    form.setValue('images', lines.join('\n'), { shouldDirty: true });

  const mutation = useMutation({
    mutationFn: async (data: EditPropertyFormData) => {
      const res = await fetch(`${API_URL}/api/properties/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify(data),
      });
      if (res.status === 401) {
        onLogOut('Your login has ended. Log in again: the edit was not saved.');
      }
      if (!res.ok) throw new Error('Failed to save the property');
      return res.json();
    },
    onSuccess: ({ refreshed }) => {
      queryClient.invalidateQueries({ queryKey: ['properties'] });
      onSaved(refreshed);
      onClose();
    },
  });

  return (
    <FormProvider {...form}>
      <PropertyDialog
        heading="Edit Property"
        submitLabel="Save Changes"
        isPending={mutation.isPending}
        error={mutation.error}
        onSubmit={form.handleSubmit((data) => mutation.mutate(data))}
        onClose={onClose}
      >
        <label className={LABEL}>
          Status
          <select {...form.register('status')} className={INPUT}>
            <option value="AVAILABLE">Available</option>
            <option value="SOLD">Sold</option>
          </select>
        </label>
        <label className={LABEL}>
          Photo addresses, one per line, the first is the main one
          <textarea rows={3} {...form.register('images')} className={INPUT} />
          <FieldError message={form.formState.errors.images?.message} />
        </label>
        <div className="flex flex-wrap gap-2">
          {photos.map((photo, index) => (
            <button
              key={index}
              type="button"
              title="Make it the main photo"
              onClick={() =>
                setPhotos([photo, ...photos.filter((_, i) => i !== index)])
              }
            >
              {/* The file of an address like /images/a.png is the site's:
                  here only its name is known. */}
              <img
                src={photo.startsWith('/') ? undefined : photo}
                alt={photo.split('/').pop()}
                className="h-16 w-24 rounded border object-cover text-xs break-all"
              />
            </button>
          ))}
        </div>
        <PhotoUpload
          label="Upload photos"
          multiple
          onUploaded={(url) =>
            setPhotos([...toLines(form.getValues('images')), url])
          }
        />
      </PropertyDialog>
    </FormProvider>
  );
}
