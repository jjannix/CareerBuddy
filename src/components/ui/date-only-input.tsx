'use client';

import type { ChangeEvent, ComponentProps } from 'react';
import { formatDateEntry, formatDateInput } from '@/lib/dates';
import { Input } from './input';

type DateOnlyInputProps = Omit<ComponentProps<typeof Input>, 'type'>;

export function DateOnlyInput({
  defaultValue,
  onChange,
  placeholder = 'DD.MM.YYYY',
  value,
  ...props
}: DateOnlyInputProps) {
  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    event.currentTarget.value = formatDateEntry(event.currentTarget.value);
    onChange?.(event);
  }

  return (
    <Input
      {...props}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      placeholder={placeholder}
      defaultValue={
        typeof defaultValue === 'string'
          ? formatDateInput(defaultValue)
          : defaultValue
      }
      value={typeof value === 'string' ? formatDateInput(value) : value}
      onChange={handleChange}
    />
  );
}
