import { zodResolver } from '@hookform/resolvers/zod';
import {
  newPropertySchema,
  type NewPropertyFormData,
} from '@real-estate-agency/db';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { FormProvider, useForm } from 'react-hook-form';
import { PhotoUpload } from './photo-upload';
import { FieldError, INPUT, LABEL, PropertyDialog } from './property-dialog';
import { getToken } from './session';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

interface AddPropertyProps {
  onClose: () => void;
  /** With false when the site did not take the change. */
  onSaved: (refreshed: boolean) => void;
  onLogOut: (reason: string) => void;
}

export function AddProperty({ onClose, onSaved, onLogOut }: AddPropertyProps) {
  const queryClient = useQueryClient();
  const form = useForm<NewPropertyFormData>({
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
        heading="Add Property"
        submitLabel="Add"
        isPending={mutation.isPending}
        error={mutation.error}
        onSubmit={form.handleSubmit((data) => mutation.mutate(data))}
        onClose={onClose}
      >
        <label className={LABEL}>
          Photo address, https://...
          <input type="text" {...form.register('imageUrl')} className={INPUT} />
          <FieldError message={form.formState.errors.imageUrl?.message} />
        </label>
        <PhotoUpload
          label="Or upload the photo"
          onUploaded={(url) =>
            form.setValue('imageUrl', url, { shouldDirty: true })
          }
        />
      </PropertyDialog>
    </FormProvider>
  );
}
