import React from 'react';
import Select, { ClassNamesConfig } from 'react-select';
import { Control, Controller, FieldValues, Path } from 'react-hook-form';

export interface OptionType {
  value: string;
  label: string;
}

interface SearchableSelectProps<TFieldValues extends FieldValues> {
  name: Path<TFieldValues>;
  control: Control<TFieldValues>;
  options: OptionType[];
  placeholder?: string;
  isLoading?: boolean;
  isDisabled?: boolean;
  isMulti?: boolean;
}

export function SearchableSelect<TFieldValues extends FieldValues>({
  name,
  control,
  options,
  placeholder = 'Select...',
  isLoading = false,
  isDisabled = false,
  isMulti = false,
}: SearchableSelectProps<TFieldValues>) {
  
  const customClassNames: ClassNamesConfig<OptionType, boolean> = {
    control: (state) =>
      `flex w-full items-center justify-between rounded-md border border-input bg-background px-3 py-1.5 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary disabled:cursor-not-allowed disabled:opacity-50 ${
        state.isFocused ? 'ring-2 ring-primary/50 border-primary' : ''
      }`,
    menu: () =>
      'mt-1 rounded-md border border-border bg-popover text-popover-foreground shadow-md z-50',
    option: (state) =>
      `relative flex w-full cursor-default select-none items-center rounded-sm py-1.5 px-2 text-sm outline-none transition-colors ${
        state.isFocused ? 'bg-muted text-foreground' : 'text-foreground'
      } ${state.isSelected ? 'bg-primary/10 text-primary font-medium' : ''}`,
    singleValue: () => 'text-foreground text-sm',
    input: () => 'text-foreground text-sm',
    placeholder: () => 'text-muted-foreground text-sm',
    indicatorSeparator: () => 'bg-border',
    dropdownIndicator: () => 'text-muted-foreground hover:text-foreground',
    clearIndicator: () => 'text-muted-foreground hover:text-foreground',
    noOptionsMessage: () => 'text-muted-foreground text-sm py-2 px-3',
  };

  return (
    <Controller
      name={name}
      control={control}
      render={({ field: { onChange, onBlur, value, ref } }) => {
        // Find the selected option object from options array based on the current field value
        const selectedValue = isMulti
          ? options.filter((opt) => (value as string[])?.includes(opt.value))
          : options.find((opt) => opt.value === value) || null;

        return (
          <Select
            ref={ref}
            value={selectedValue}
            onChange={(val) => {
              if (isMulti) {
                onChange((val as OptionType[]).map((v) => v.value));
              } else {
                onChange((val as OptionType)?.value || '');
              }
            }}
            onBlur={onBlur}
            options={options}
            placeholder={placeholder}
            isLoading={isLoading}
            isDisabled={isDisabled}
            isMulti={isMulti}
            isClearable
            isSearchable
            unstyled
            classNames={customClassNames}
            menuPortalTarget={typeof document !== 'undefined' ? document.body : null}
            styles={{ menuPortal: base => ({ ...base, zIndex: 9999 }) }}
          />
        );
      }}
    />
  );
}
