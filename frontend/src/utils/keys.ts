const IGNORED_KEYS = new Set([
  'Shift',
  'Control',
  'Alt',
  'AltGraph',
  'Meta',
  'CapsLock',
  'Tab',
  'Escape',
  'Dead',
  'Unidentified',
]);

/** True for any real keypress that should advance a dialog (not modifiers, Tab or Escape). */
export function isAdvanceKey(e: KeyboardEvent): boolean {
  if (e.ctrlKey || e.metaKey || e.altKey) return false;
  return !IGNORED_KEYS.has(e.key);
}
