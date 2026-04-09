import { useNavigate } from 'react-router-dom';
import type { Employee, Checklist } from '../types';
import { ProgressBar } from './ProgressBar';
import styles from './EmployeeCard.module.css';

interface EmployeeCardProps {
  employee: Employee;
  checklist?: Checklist;
}

function countSubtasks(checklist: Checklist): number {
  return checklist.phases.reduce(
    (acc, phase) =>
      acc +
      phase.sections.reduce((sacc, section) => sacc + section.subtasks.length, 0),
    0
  );
}

export function EmployeeCard({ employee, checklist }: EmployeeCardProps) {
  const navigate = useNavigate();
  const total = checklist ? countSubtasks(checklist) : 0;
  const done = Object.values(employee.checked || {}).filter(Boolean).length;

  return (
    <div className={styles.card} onClick={() => navigate(`/admin/employees/${employee.id}`)}>
      <div className={styles.top}>
        <div className={styles.avatar}>
          {employee.name.charAt(0).toUpperCase()}
        </div>
        <div className={styles.info}>
          <div className={styles.name}>{employee.name}</div>
          <div className={styles.position}>{employee.position}</div>
        </div>
      </div>
      <div className={styles.bottom}>
        <div className={styles.checklistName}>{checklist?.name || 'Bez checklistu'}</div>
        <div className={styles.progress}>
          <ProgressBar done={done} total={total} />
          <span className={styles.pct}>
            {total === 0 ? '0' : Math.round((done / total) * 100)}%
          </span>
        </div>
      </div>
    </div>
  );
}
