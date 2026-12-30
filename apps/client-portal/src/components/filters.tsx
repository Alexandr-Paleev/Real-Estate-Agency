'use client';

import { ChevronDown, Heart, MapPin, X } from 'lucide-react';
import { FILTERS } from '@/lib/filters';
import { inLang } from '@/lib/labels';

const CELL =
  'h-12 w-full rounded-lg border border-input bg-background text-sm transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';
const BUTTON =
  'flex items-center justify-center gap-2 px-4 font-medium lg:w-auto';
const CHOSEN = 'border-primary font-medium text-primary';

interface FiltersProps {
  params: URLSearchParams;
  lang: string;
}

/** Keeps the choice in the page's address: it can be sent and gone back to. */
export function setFilters(params: URLSearchParams) {
  const query = params.toString();
  window.history.replaceState(
    null,
    '',
    window.location.pathname + (query && `?${query}`),
  );
}

export function Filters({ params, lang }: FiltersProps) {
  const change = (name: string, value: string) => {
    // Not from params: they come a moment later than the address.
    const next = new URLSearchParams(window.location.search);
    if (value) next.set(name, value);
    else next.delete(name);
    setFilters(next);
  };

  // A number like the others in the list, anything else as it is.
  const format = (value: string) =>
    Number(value) ? Number(value).toLocaleString('en-US') : value;

  return (
    // On a phone two in a row, on a wide screen all in one.
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:flex">
      {Object.entries(FILTERS).map(([name, { label, options }]) => (
        <label key={name} className="relative min-w-0 lg:flex-1">
          <span className="pointer-events-none absolute left-3.25 top-1 text-xs text-muted-foreground">
            {inLang(label, lang)}
          </span>
          <select
            value={params.get(name) ?? ''}
            onChange={(event) => change(name, event.target.value)}
            className={`${CELL} cursor-pointer appearance-none truncate pl-3 pr-8 pt-4 ${params.get(name) ? CHOSEN : ''}`}
          >
            {options.map(([value, text]) => (
              <option key={value} value={value}>
                {inLang(text, lang)}
              </option>
            ))}
            {/* From an address or a search in words: anything may come. */}
            {params.has(name) &&
              !options.some(([value]) => value === params.get(name)) && (
                <option value={params.get(name) ?? ''}>
                  {format(params.get(name) ?? '')}
                </option>
              )}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-4 h-4 w-4 text-muted-foreground" />
        </label>
      ))}
      <button
        aria-pressed={params.has('saved')}
        className={`${CELL} ${BUTTON} ${params.has('saved') ? CHOSEN : ''}`}
        onClick={() => change('saved', params.has('saved') ? '' : '1')}
      >
        <Heart
          className={`h-4 w-4 ${params.has('saved') ? 'fill-current' : ''}`}
        />
        {inLang({ EN: 'Saved', RU: 'Сохранённые', TH: 'ที่บันทึกไว้' }, lang)}
      </button>
      {params.size > 0 && (
        <button
          className={`${CELL} ${BUTTON}`}
          onClick={() => setFilters(new URLSearchParams())}
        >
          <X className="h-4 w-4" />
          {inLang({ EN: 'Reset', RU: 'Сбросить', TH: 'ล้างตัวกรอง' }, lang)}
        </button>
      )}
      {/* On a wide screen the map is above the filters. */}
      <a href="#map" className={`${CELL} ${BUTTON} odd:col-span-2 md:hidden`}>
        <MapPin className="h-4 w-4" />
        {inLang({ EN: 'On the map', RU: 'На карте', TH: 'บนแผนที่' }, lang)}
      </a>
    </div>
  );
}
