import { useEffect, useId, useRef, useState } from 'react';
import Icon from './Icon.jsx';

// Custom listbox select: styled trigger + floating menu, full keyboard support.
// options: [{ value, label, description?, disabled?, badge? }]
export default function Select({ id, value, onChange, options = [], placeholder = 'Select…', disabled = false, optionIcon, 'aria-invalid': invalid, 'aria-describedby': describedBy }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [up, setUp] = useState(false);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const listRef = useRef(null);
  const typed = useRef({ text: '', timer: null });
  const listId = useId();
  const selected = options.find(option => option.value === value);
  const enabled = options.map((option, index) => (option.disabled ? null : index)).filter(index => index !== null);

  function openMenu() {
    if (disabled) return;
    const rect = rootRef.current?.getBoundingClientRect();
    if (rect) { const below = window.innerHeight - rect.bottom; setUp(below < 300 && rect.top > below); }
    const current = options.findIndex(option => option.value === value && !option.disabled);
    setActive(current >= 0 ? current : enabled[0] ?? -1);
    setOpen(true);
  }
  function close(focusTrigger = true) { setOpen(false); if (focusTrigger) triggerRef.current?.focus(); }
  function choose(index) {
    const option = options[index];
    if (!option || option.disabled) return;
    onChange?.(option.value);
    close();
  }
  function move(step) {
    if (!enabled.length) return;
    const position = enabled.indexOf(active);
    const next = position < 0 ? (step > 0 ? 0 : enabled.length - 1) : Math.min(Math.max(position + step, 0), enabled.length - 1);
    setActive(enabled[next]);
  }
  function typeAhead(key) {
    clearTimeout(typed.current.timer);
    typed.current.text += key.toLowerCase();
    typed.current.timer = setTimeout(() => { typed.current.text = ''; }, 600);
    const match = enabled.find(index => options[index].label.toLowerCase().startsWith(typed.current.text));
    if (match !== undefined) { if (open) setActive(match); else onChange?.(options[match].value); }
  }
  function onKeyDown(event) {
    switch (event.key) {
      case 'ArrowDown': event.preventDefault(); open ? move(1) : openMenu(); break;
      case 'ArrowUp': event.preventDefault(); open ? move(-1) : openMenu(); break;
      case 'Home': if (open) { event.preventDefault(); setActive(enabled[0] ?? -1); } break;
      case 'End': if (open) { event.preventDefault(); setActive(enabled[enabled.length - 1] ?? -1); } break;
      case 'Enter': case ' ':
        event.preventDefault();
        if (open && active >= 0) choose(active); else if (!open) openMenu();
        break;
      case 'Escape': if (open) { event.preventDefault(); event.stopPropagation(); close(); } break;
      case 'Tab': if (open) close(false); break;
      default: if (event.key.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey) typeAhead(event.key);
    }
  }

  useEffect(() => {
    if (!open) return;
    const onPointerDown = event => { if (!rootRef.current?.contains(event.target)) close(false); };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);
  useEffect(() => {
    if (open && active >= 0) listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);
  useEffect(() => () => clearTimeout(typed.current.timer), []);
  useEffect(() => { if (disabled && open) setOpen(false); }, [disabled, open]);

  return <div ref={rootRef} className={`select${open ? ' is-open' : ''}`}>
    <button ref={triggerRef} id={id} type="button" className="select-trigger" disabled={disabled}
      role="combobox" aria-haspopup="listbox" aria-expanded={open} aria-controls={listId}
      aria-activedescendant={open && active >= 0 ? `${listId}-${active}` : undefined}
      aria-invalid={invalid} aria-describedby={describedBy}
      onClick={() => (open ? close() : openMenu())} onKeyDown={onKeyDown}>
      <span className={`select-value${selected ? '' : ' is-placeholder'}`}>{selected ? selected.label : placeholder}</span>
      <Icon name="chevronDown" size={18} className="select-chevron"/>
    </button>
    {open && <ul ref={listRef} id={listId} role="listbox" className={`select-menu${up ? ' is-up' : ''}`} tabIndex={-1}>
      {options.length ? options.map((option, index) => {
        const isSelected = option.value === value;
        return <li key={option.value} id={`${listId}-${index}`} data-index={index} role="option" aria-selected={isSelected} aria-disabled={option.disabled || undefined}
          className={`select-option${index === active ? ' is-active' : ''}${isSelected ? ' is-selected' : ''}${option.disabled ? ' is-disabled' : ''}`}
          onMouseDown={event => event.preventDefault()} onMouseEnter={() => !option.disabled && setActive(index)} onClick={() => choose(index)}>
          {optionIcon && <span className="select-option-icon"><Icon name={optionIcon} size={16}/></span>}
          <span className="select-option-text"><span className="select-option-label">{option.label}</span>{option.description && <span className="select-option-desc">{option.description}</span>}</span>
          {option.badge ? <span className="select-option-badge">{option.badge}</span> : isSelected && <Icon name="check" size={16} strokeWidth={2.5} className="select-check"/>}
        </li>;
      }) : <li className="select-empty" role="presentation">No options available</li>}
    </ul>}
  </div>;
}
