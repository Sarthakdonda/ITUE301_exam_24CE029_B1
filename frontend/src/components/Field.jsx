import { cloneElement, useId } from 'react';
import Icon from './Icon.jsx';

// Labelled form control with optional leading icon, trailing slot, hint and error text.
export default function Field({ label, icon, error, hint, trailing, children, className = '' }) {
  const id = useId();
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = [hint && hintId, error && errorId].filter(Boolean).join(' ') || undefined;
  const control = cloneElement(children, { id, 'aria-invalid': error ? true : undefined, 'aria-describedby': describedBy });
  const classes = ['field', error && 'has-error', icon && 'has-icon', trailing && 'has-trailing', className].filter(Boolean).join(' ');
  return <div className={classes}>
    <label className="field-label" htmlFor={id}>{label}</label>
    <div className="field-control">{icon && <Icon name={icon} size={18} className="field-icon"/>}{control}{trailing}</div>
    {(hint || error) && <div className="field-foot">
      {error ? <small className="field-error" id={errorId}><Icon name="alert" size={13}/>{error}</small> : <span/>}
      {hint && <small className="field-hint" id={hintId}>{hint}</small>}
    </div>}
  </div>;
}
