'use client';

import { FILTERS } from '@/lib/filters';
import { inLang } from '@/lib/labels';
import { Button } from './ui/button';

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
    <div className="mb-8 flex flex-wrap items-end gap-4">
      {Object.entries(FILTERS).map(([name, { label, options }]) => (
        <label key={name} className="text-sm text-muted-foreground">
          {inLang(label, lang)}
          <select
            value={params.get(name) ?? ''}
            onChange={(event) => change(name, event.target.value)}
            className="mt-1 block h-10 rounded-md border border-input bg-background px-3 text-foreground"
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
        </label>
      ))}
      <Button
        variant="outline"
        aria-pressed={params.has('saved')}
        className="aria-pressed:border-primary aria-pressed:text-primary"
        onClick={() => change('saved', params.has('saved') ? '' : '1')}
      >
        ♥ {inLang({ EN: 'Saved', RU: 'Сохранённые', TH: 'ที่บันทึกไว้' }, lang)}
      </Button>
      {params.size > 0 && (
        <Button
          variant="outline"
          onClick={() => setFilters(new URLSearchParams())}
        >
          {inLang({ EN: 'Reset', RU: 'Сбросить', TH: 'ล้างตัวกรอง' }, lang)}
        </Button>
      )}
      {/* On a wide screen the map is above the filters. */}
      <a href="#map" className="py-2 text-sm underline md:hidden">
        {inLang({ EN: 'On the map', RU: 'На карте', TH: 'บนแผนที่' }, lang)}
      </a>
    </div>
  );
}
