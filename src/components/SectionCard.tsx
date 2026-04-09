import type { Section } from '../types';
import { SubtaskRow } from './SubtaskRow';
import styles from './SectionCard.module.css';

interface SectionCardProps {
  section: Section;
  checked: Record<string, boolean>;
  onToggle: (id: string) => void;
  isAdmin?: boolean;
}

export function SectionCard({ section, checked, onToggle, isAdmin = false }: SectionCardProps) {
  const sorted = [...section.subtasks].sort((a, b) => a.order - b.order);
  const total = sorted.length;
  const done = sorted.filter((s) => checked[s.id]).length;
  const allDone = total > 0 && done === total;

  return (
    <div className={`${styles.card} ${allDone ? styles.allDone : ''}`}>
      <div className={styles.header}>
        <h3 className={styles.title}>{section.title}</h3>
        <span className={styles.counter}>
          {done}/{total}
        </span>
      </div>
      <div className={styles.subtasks}>
        {sorted.map((subtask) => (
          <SubtaskRow
            key={subtask.id}
            subtask={subtask}
            checked={!!checked[subtask.id]}
            onToggle={onToggle}
            isAdmin={isAdmin}
          />
        ))}
        {sorted.length === 0 && (
          <p className={styles.empty}>Žádné úkoly v této sekci</p>
        )}
      </div>
    </div>
  );
}
