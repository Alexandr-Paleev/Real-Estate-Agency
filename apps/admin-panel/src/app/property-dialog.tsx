import type { PropertyFields } from '@real-estate-agency/db';
import { useIsMutating } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { useFormContext } from 'react-hook-form';
import { Modal } from './modal';
import { PhotoUpload } from './photo-upload';

export const INPUT =
  'mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm font-normal focus:outline-none focus:ring-2 focus:ring-blue-500';
export const LABEL = 'block text-sm font-medium text-gray-700';

const LANGUAGES = [
  ['EN', ''],
  ['RU', ', optional'],
  ['TH', ', optional'],
] as const;

interface PropertyDialogProps {
  heading: string;
  submitLabel: string;
  isPending: boolean;
  error: Error | null;
  onSubmit: () => void;
  onClose: () => void;
  children: ReactNode;
}

/**
 * The window of the Add and Edit forms with the fields both have. It needs a
 * FormProvider around it; a form's own fields are its children.
 */
export function PropertyDialog(props: PropertyDialogProps) {
  const {
    register,
    setValue,
    formState: { errors, isDirty },
  } = useFormContext<PropertyFields>();
  const [openedAt] = useState(Date.now);
  // Saved now, the property would stay without the photos on their way. Those
  // of a window closed before do not count.
  const isUploading =
    useIsMutating({
      mutationKey: ['photo'],
      predicate: ({ state }) => state.submittedAt >= openedAt,
    }) > 0;

  const close = () => {
    if (props.isPending) return; // it is being saved already
    const isSafe = !isDirty && !isUploading;
    if (isSafe || confirm('Close without saving the changes?')) {
      props.onClose();
    }
  };

  const number = (label: string, name: 'price' | 'lat' | 'lng') => (
    <label className={LABEL}>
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

  const fact = (
    label: string,
    name: 'bedrooms' | 'bathrooms' | 'area' | 'landArea',
  ) => (
    <label className={LABEL}>
      {label}
      <input
        type="number"
        {...register(name, {
          setValueAs: (v) => (v === '' || v == null ? null : Number(v)),
        })}
        className={INPUT}
      />
      <FieldError message={errors[name] && 'Enter a whole number'} />
    </label>
  );

  return (
    <Modal
      role="dialog"
      aria-labelledby="property-dialog"
      onEscape={close}
      className="overflow-y-auto"
    >
      <div className="bg-white rounded-lg shadow-xl max-w-2xl mx-auto my-8 p-6">
        <h3
          id="property-dialog"
          className="text-xl font-bold text-gray-900 mb-1"
        >
          {props.heading}
        </h3>
        <p className="text-sm text-gray-500 mb-6">
          Where Russian or Thai is empty, the site shows the English text.
        </p>

        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            props.onSubmit();
          }}
          className="space-y-4"
        >
          {LANGUAGES.map(([lang, note]) => (
            <label key={lang} className={LABEL}>
              Title ({lang}){note}
              <input
                type="text"
                {...register(`title.${lang}`)}
                className={INPUT}
              />
              <FieldError message={errors.title?.[lang]?.message} />
            </label>
          ))}
          {LANGUAGES.map(([lang, note]) => (
            <label key={lang} className={LABEL}>
              Description ({lang}){note}
              <textarea
                rows={2}
                {...register(`description.${lang}`)}
                className={INPUT}
              />
              <FieldError message={errors.description?.[lang]?.message} />
            </label>
          ))}

          <div className="grid grid-cols-2 gap-4">
            <label className={LABEL}>
              Type
              <select {...register('type')} className={INPUT}>
                <option value="VILLA">Villa</option>
                <option value="CONDO">Condo</option>
              </select>
            </label>
            {number('Price (THB)', 'price')}
            {number('Latitude, about 7.9 in Phuket', 'lat')}
            {number('Longitude, about 98.3 in Phuket', 'lng')}
            {fact('Bedrooms, optional', 'bedrooms')}
            {fact('Bathrooms, optional', 'bathrooms')}
            {fact('Living area in m², optional', 'area')}
            {fact('Land in m², optional', 'landArea')}
            <label className={LABEL}>
              Ownership
              <select
                {...register('tenure', { setValueAs: (v) => v || null })}
                className={INPUT}
              >
                <option value="">Not said</option>
                <option value="FREEHOLD">Freehold</option>
                <option value="LEASEHOLD">Leasehold</option>
              </select>
            </label>
          </div>

          {props.children}

          <label className={LABEL}>
            Floor plan address, optional
            <input
              type="text"
              {...register('plan', { setValueAs: (v) => v?.trim() || null })}
              className={INPUT}
            />
            <FieldError message={errors.plan?.message} />
          </label>
          <PhotoUpload
            label="Or upload the floor plan"
            onUploaded={(url) => setValue('plan', url, { shouldDirty: true })}
          />

          {props.error && (
            <p role="alert" className="text-red-600 text-sm">
              {props.error.message}
            </p>
          )}

          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={close}
              disabled={props.isPending}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={props.isPending || isUploading}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50"
            >
              {props.isPending
                ? 'Saving...'
                : isUploading
                  ? 'Uploading...'
                  : props.submitLabel}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}

export function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <span className="block text-red-500 text-xs font-normal mt-1">
      {message}
    </span>
  );
}
