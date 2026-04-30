'use client'

import { useRef, useState } from 'react'

function isoToDDMMYYYY(iso) {
  if (!iso) return ''
  const m = String(iso).match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!m) return ''
  return `${m[3]}-${m[2]}-${m[1]}`
}

export default function DateInput({
  value,
  defaultValue,
  onChange,
  className = '',
  placeholder = 'DD-MM-YYYY',
  required,
  disabled,
  min,
  max,
  name,
  id,
  ...rest
}) {
  const isControlled = value !== undefined
  const [internal, setInternal] = useState(defaultValue || '')
  const current = isControlled ? (value || '') : internal
  const nativeRef = useRef(null)

  function open() {
    const el = nativeRef.current
    if (!el || disabled) return
    try { el.showPicker?.() } catch {}
  }

  function handleChange(e) {
    if (!isControlled) setInternal(e.target.value)
    if (onChange) onChange(e)
  }

  return (
    <span style={{ position: 'relative', display: 'inline-block', width: '100%' }}>
      <input
        type="text"
        readOnly
        value={isoToDDMMYYYY(current)}
        placeholder={placeholder}
        onClick={open}
        onFocus={open}
        className={className}
        required={required}
        disabled={disabled}
        id={id}
        {...rest}
      />
      <input
        ref={nativeRef}
        type="date"
        name={name}
        value={current}
        onChange={handleChange}
        disabled={disabled}
        min={min}
        max={max}
        tabIndex={-1}
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: '100%',
          height: '100%',
          opacity: 0,
          pointerEvents: 'none',
        }}
      />
    </span>
  )
}
