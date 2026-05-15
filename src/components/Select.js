'use client'

import { useState, useRef, useEffect, useCallback, Children, isValidElement } from 'react'
import { createPortal } from 'react-dom'
import { ChevronDown } from 'lucide-react'

// Drop-in replacement for a native <select>.
//
// The native <option> popup is drawn by the OS and can't be styled — so its
// corners, colours and shadow never match the box. This renders a styled
// button + a portal-positioned `.dropdown-menu` list instead, so the OPEN
// list matches the box (rounded, themed, shadowed) and escapes any
// overflow/clipping containers.
//
// It's a near-literal swap for <select>:
//   - keep your <option> / <optgroup> children (parsed as config)
//   - keep `value` (controlled) OR `defaultValue` (uncontrolled)
//   - keep `className`, `disabled`, `id`, `name`, `aria-label`
//   - `onChange` is called with a synthetic { target: { value, name } } so
//     existing `e => e.target.value` handlers keep working unchanged
//   - a hidden <input name={name}> is rendered so forms read via FormData
//     still pick the value up
//
// Not supported (none used in this codebase): `multiple`, and native
// `required` validation (a custom control can't trigger it — these forms
// validate in JS or server-side).

function elementText(node) {
  if (node == null || node === false) return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(elementText).join('')
  if (isValidElement(node)) return elementText(node.props.children)
  return ''
}

function toOption(el) {
  const label = elementText(el.props.children)
  return {
    value: el.props.value !== undefined ? el.props.value : label,
    label,
    disabled: !!el.props.disabled,
  }
}

// Parse <option> / <optgroup> children into a render model. Falsy children
// (from `cond && <option>`) are dropped by Children.toArray.
function parseOptions(children) {
  const out = []
  Children.toArray(children).forEach(child => {
    if (!isValidElement(child)) return
    if (child.type === 'optgroup') {
      const opts = []
      Children.toArray(child.props.children).forEach(opt => {
        if (isValidElement(opt) && opt.type === 'option') opts.push(toOption(opt))
      })
      out.push({ group: child.props.label || '', options: opts })
    } else if (child.type === 'option') {
      out.push(toOption(child))
    }
  })
  return out
}

// Flat list of selectable options (groups expanded) for lookup + keyboard nav.
function flatten(parsed) {
  const flat = []
  parsed.forEach(item => {
    if (item.group !== undefined) flat.push(...item.options)
    else flat.push(item)
  })
  return flat
}

export default function Select({
  value,
  defaultValue,
  onChange,
  disabled = false,
  className = '',
  children,
  placeholder = 'Select…',
  name,
  id,
  'aria-label': ariaLabel,
}) {
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState(null)
  const [activeIdx, setActiveIdx] = useState(-1)
  // Uncontrolled mode: track the value internally, seeded from defaultValue.
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue ?? '')
  const btnRef = useRef(null)
  const listRef = useRef(null)

  const isControlled = value !== undefined
  const currentValue = isControlled ? value : uncontrolledValue

  const parsed = parseOptions(children)
  const flat = flatten(parsed)
  const current = flat.find(o => String(o.value) === String(currentValue))

  const place = useCallback(() => {
    const r = btnRef.current?.getBoundingClientRect()
    if (r) setPos({ top: r.bottom + 4, left: r.left, width: r.width })
  }, [])

  // While open: re-measure the trigger on scroll/resize so the fixed menu
  // follows its button instead of drifting (or vanishing) as the page
  // scrolls; only close once the trigger scrolls out of view. Also close on
  // any click outside the trigger or the list.
  useEffect(() => {
    if (!open) return
    function reposition(e) {
      // Ignore scrolls that originate inside the menu's own scroll area.
      if (e?.type === 'scroll' && listRef.current?.contains(e.target)) return
      const r = btnRef.current?.getBoundingClientRect()
      if (!r) return
      if (r.bottom < 0 || r.top > window.innerHeight) { setOpen(false); return }
      setPos({ top: r.bottom + 4, left: r.left, width: r.width })
    }
    function onDocClick(e) {
      if (btnRef.current?.contains(e.target) || listRef.current?.contains(e.target)) return
      setOpen(false)
    }
    window.addEventListener('scroll', reposition, true)
    window.addEventListener('resize', reposition)
    document.addEventListener('mousedown', onDocClick)
    return () => {
      window.removeEventListener('scroll', reposition, true)
      window.removeEventListener('resize', reposition)
      document.removeEventListener('mousedown', onDocClick)
    }
  }, [open])

  function openMenu() {
    if (disabled) return
    place()
    setActiveIdx(flat.findIndex(o => String(o.value) === String(currentValue)))
    setOpen(true)
  }

  function choose(opt) {
    if (opt.disabled) return
    setOpen(false)
    if (String(opt.value) === String(currentValue)) return
    if (!isControlled) setUncontrolledValue(opt.value)
    onChange?.({ target: { value: opt.value, name } })
  }

  function onKeyDown(e) {
    if (disabled) return
    if (!open) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
        e.preventDefault()
        openMenu()
      }
      return
    }
    if (e.key === 'Escape' || e.key === 'Tab') {
      setOpen(false)
      return
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!flat.length) return
      const dir = e.key === 'ArrowDown' ? 1 : -1
      let i = activeIdx < 0 ? (dir === 1 ? -1 : 0) : activeIdx
      for (let step = 0; step < flat.length; step++) {
        i = (i + dir + flat.length) % flat.length
        if (!flat[i].disabled) break
      }
      setActiveIdx(i)
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      if (activeIdx >= 0 && flat[activeIdx]) choose(flat[activeIdx])
    }
  }

  function renderOption(opt) {
    const isSelected = String(opt.value) === String(currentValue)
    const isActive = activeIdx >= 0 && flat[activeIdx] && String(flat[activeIdx].value) === String(opt.value)
    return (
      <button
        key={String(opt.value)}
        type="button"
        role="option"
        aria-selected={isSelected}
        disabled={opt.disabled}
        title={opt.label}
        onClick={() => choose(opt)}
        onMouseEnter={() => setActiveIdx(flat.findIndex(o => String(o.value) === String(opt.value)))}
        className={`dropdown-item w-full justify-between ${isSelected ? 'font-semibold text-[var(--foreground)]' : ''} ${isActive ? 'active' : ''}`}
      >
        <span className="truncate">{opt.label || ' '}</span>
      </button>
    )
  }

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        id={id}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={onKeyDown}
        className={`flex items-center justify-between gap-2 text-left ${className}`}
      >
        <span className={`truncate ${current ? '' : 'text-[var(--gray-500)]'}`}>
          {current ? current.label : placeholder}
        </span>
        <ChevronDown size={15} className="shrink-0 text-[var(--gray-500)]" />
      </button>

      {/* Hidden field so forms read via FormData still pick up the value. */}
      {name && <input type="hidden" name={name} value={currentValue ?? ''} />}

      {open && pos && typeof document !== 'undefined' && createPortal(
        <div
          ref={listRef}
          role="listbox"
          className="fixed z-[61] dropdown-menu max-h-72 overflow-y-auto"
          style={{ top: pos.top, left: pos.left, width: pos.width, minWidth: pos.width }}
        >
          {parsed.map((item, i) => (
            item.group !== undefined ? (
              <div key={`g${i}`}>
                {item.group && (
                  <div className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-[var(--gray-500)]">
                    {item.group}
                  </div>
                )}
                {item.options.map(renderOption)}
              </div>
            ) : renderOption(item)
          ))}
        </div>,
        document.body,
      )}
    </>
  )
}
