import type { Subtask } from '../types';
import styles from './SubtaskRow.module.css';

interface SubtaskRowProps {
  subtask: Subtask;
  checked: boolean;
  onToggle: (id: string) => void;
  isAdmin?: boolean;
}

export function SubtaskRow({ subtask, checked, onToggle, isAdmin = false }: SubtaskRowProps) {
  return (
    <div className={`${styles.row} ${checked ? styles.checked : ''}`}>
      <label className={styles.label}>
        <button
          className={`${styles.checkbox} ${checked ? styles.checkboxChecked : ''}`}
          onClick={() => !isAdmin && onToggle(subtask.id)}
          aria-pressed={checked}
          aria-label={`Označit: ${subtask.title}`}
          disabled={isAdmin}
          style={isAdmin ? { cursor: 'default' } : undefined}
        >
          {checked && (
            <svg width="11" height="9" viewBox="0 0 11 9" fill="none">
              <path d="M1 4L4 7L10 1" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </button>
        <span className={styles.title}>{subtask.title}</span>
      </label>
      {subtask.links && subtask.links.length > 0 && (
        <div className={styles.links}>
          {subtask.links.map((link) => (
            <a
              key={link.id}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.link}
            >
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                <path d="M5 2H2C1.44772 2 1 2.44772 1 3V10C1 10.5523 1.44772 11 2 11H9C9.55228 11 10 10.5523 10 10V7M7 1H11M11 1V5M11 1L5 7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              {link.label}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
