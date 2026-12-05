import React, { type JSX } from 'react'

interface LabelledInputProps {
  label: string
  placeholder?: string
  // Without onChange the field is read-only, for displaying a value
  inputValue?: string
  multiline?: boolean
  required?: boolean
  onChange?: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void
}

export default function LabelledInput({
  label,
  placeholder,
  onChange,
  inputValue,
  multiline,
  required = false,
}: LabelledInputProps): JSX.Element {
  const id = React.useId()
  const field = {
    id,
    placeholder,
    value: inputValue,
    readOnly: !onChange,
    required,
    onChange,
  }

  return (
    <div className='flex flex-col gap-1.5 w-full'>
      <label htmlFor={id} className='text-sm font-semibold text-slate-300'>
        {label}
      </label>
      {multiline ? (
        <textarea className='input resize-none min-h-[110px] scrollbarStyle' {...field} />
      ) : (
        <input className='input' type='text' {...field} />
      )}
    </div>
  )
}
