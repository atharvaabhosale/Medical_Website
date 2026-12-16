import { forwardRef } from 'react';
import type { ChangeEvent, InputHTMLAttributes } from 'react';
import { Search, X } from 'lucide-react';
import { Input } from './Input';

export interface SearchInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'onChange'> {
  label?: string;
  hint?: string;
  error?: string;
  onValueChange?: (value: string) => void;
  onChange?: InputHTMLAttributes<HTMLInputElement>['onChange'];
  onClear?: () => void;
  containerClassName?: string;
}

export const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(function SearchInput(
  { value, onValueChange, onChange, onClear, placeholder = 'Search…', label, hint, error, containerClassName, ...rest },
  ref,
) {
  const hasValue = typeof value === 'string' && value.length > 0;

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    onChange?.(event);
    onValueChange?.(event.target.value);
  };

  const handleClear = () => {
    onValueChange?.('');
    onClear?.();
  };

  return (
    <Input
      ref={ref}
      type="search"
      role="searchbox"
      label={label}
      hint={hint}
      error={error}
      placeholder={placeholder}
      value={value}
      onChange={handleChange}
      containerClassName={containerClassName}
      leftIcon={<Search className="h-4 w-4" />}
      rightSlot={
        hasValue ? (
          <button
            type="button"
            onClick={handleClear}
            aria-label="Clear search"
            className="inline-flex h-6 w-6 items-center justify-center rounded-sm text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : undefined
      }
      {...rest}
    />
  );
});
