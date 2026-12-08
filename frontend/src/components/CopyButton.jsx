import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';

export default function CopyButton({ value, label = 'Copy tracking ID' }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1600);
    } catch { /* Clipboard unavailable; the ID text stays selectable. */ }
  }
  return <button type="button" className={`copy-btn${copied ? ' is-copied' : ''}`} onClick={copy} aria-label={copied ? 'Copied' : label} title={copied ? 'Copied' : label}>
    <Icon name={copied ? 'check' : 'copy'} size={14} strokeWidth={copied ? 3 : 2}/>
  </button>;
}
