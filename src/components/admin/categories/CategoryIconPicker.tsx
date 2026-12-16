import { CATEGORY_ICON_OPTIONS, categoryIconComponents } from '@/config/categories';
import type { CategoryIconName } from '@/config/categories';
import { cn } from '@/lib/cn';

export interface CategoryIconPickerProps {
  value: string;
  onChange: (value: CategoryIconName) => void;
  error?: string;
}

/** Icon picker for the category form. One icon per category. */
export function CategoryIconPicker({ value, onChange, error }: CategoryIconPickerProps) {
  return (
    <fieldset className="min-w-0">
      <legend className="text-sm font-medium text-ink">Category icon</legend>
      <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {CATEGORY_ICON_OPTIONS.map((option) => {
          const Icon = categoryIconComponents[option.value];
          const active = value === option.value;
          return (
            <label
              key={option.value}
              className={cn(
                'flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2.5 text-sm transition-colors',
                'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand-600',
                active
                  ? 'border-brand-600 bg-brand-50 text-brand-800 ring-1 ring-brand-600'
                  : 'border-border bg-surface-raised text-ink-soft hover:border-border-strong hover:bg-surface',
              )}
            >
              <input
                id={option.value === value ? 'category-icon' : undefined}
                type="radio"
                name="category-icon"
                value={option.value}
                checked={active}
                onChange={() => onChange(option.value)}
                className="sr-only"
              />
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{option.label}</span>
            </label>
          );
        })}
      </div>
      {error ? (
        <p role="alert" className="mt-1.5 text-xs text-danger-600">
          {error}
        </p>
      ) : (
        <p className="mt-1.5 text-xs text-ink-muted">Shown on the category card and category page.</p>
      )}
    </fieldset>
  );
}
