import { useNavigate, useLocation } from 'react-router-dom';
import type { Employee, Checklist, Phase } from '../types';
import { ProgressBar } from './ProgressBar';
import styles from './Sidebar.module.css';

const LOGO_SRC =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAIAAADYYG7QAAABCGlDQ1BJQ0MgUHJvZmlsZQAAeJxjYGA8wQAELAYMDLl5JUVB7k4KEZFRCuwPGBiBEAwSk4sLGHADoKpv1yBqL+viUYcLcKakFicD6Q9ArFIEtBxopAiQLZIOYWuA2EkQtg2IXV5SUAJkB4DYRSFBzkB2CpCtkY7ETkJiJxcUgdT3ANk2uTmlyQh3M/Ck5oUGA2kOIJZhKGYIYnBncAL5H6IkfxEDg8VXBgbmCQixpJkMDNtbGRgkbiHEVBYwMPC3MDBsO48QQ4RJQWJRIliIBYiZ0tIYGD4tZ2DgjWRgEL7AwMAVDQsIHG5TALvNnSEfCNMZchhSgSKeDHkMyQx6QJYRgwGDIYMZAKbWPz9HbOBQAAAEdklEQVR4nMWXX27iVhjFz3evTbjOqBvoSNVAputomWqgC4A3TJ7Cn26k65juoFKlTmZsV6OuAkYDD6lU5qmGQBTg+uuDDZiEP8ZAwquv7R/nnO/ca7yxXwMgQXjenxAEvKhU8evfbwvVCwBCPh+TlAScl+1vfv8k7kbT0i8XBfsi0Pw8DEKQ1qpiG5cNHo0EgW7/uy8284Xq62dgEhJBYJWrpl0PBj4IAgRBNPInxVbuqXWSkgJ9Xq4ataYe+iCAyAAQco38SamZB+C++ywkBZpPSyMEaW2VbaN2pYc+kQABgIguz3UqNfNPoZOQFARWuWpcXgXDIRFh/jaxXEQgolt/Ujw1k5QUaKtclbWGHgwQo1kFQqTT2J+UmhcF+zQZlxJaq0rVuGwEQ59WaQAYD28gEGjk3xebOTDc3zrHzJOQpBfahDQP/7BYcxuBiMb+pNjK/Vg9nncicsqoNYINNBuAYkw/t47UTwuapVPrH7gBCMuMl1q5Q5mWfdPQAx+babAmQ6tMAiFTHgT3Xao8CUlavyjbslafbdUmWr7jcQRBdOvfl5r5gv393jqJUJukNAmAYkzF5qv9vJs7lZwGOyyLMyHa74BkXSAkaa0qVVGrb5rw9fclAkJsb2nldndmOFOVqmk3eDAgEglp9gHCwrtJsZkrbOmnaGewZa0eDH086uLjAWG5txRb+fU6RU7ZxuUVR/vUfmWRLEOrTBSdVXLAahcIiUBbFduww9yIvbRJC4RYPzVzAEfnJwjS+rxsS7uuh37qr4ZUQDGm4vxMR9BWxTaqdR1OeApxDgJCvAsu5Gz6afxDpnY13WfCjw2EKE88nmbefCfHr/TdlAiH0BwExAAYlklOe+p0WdEfrCd4WYQep/brICAwlElOe+b1YJ1Jxjn3PwKgw5j27KEFDMMyye3M3F6QzQhmBjNMC32H/3kPaYUKpvjtrVDolDLJ6czcLquMZJ6/mxmmwr8OGHj5FvouhU77K7TQpssq1GblKsNU3Hdwk1KnPYAY4BVtHtGsMLm4+TMFU1KgxUy5He1toXnI9B5S7cWUOEMMZQq3M/W6nN1OE2f6Gs5dmCckidRuhRhgQIW5+cIqg900CybDQt/BzTVkNqFKCSxjKIPczszr6uwZBbzP4ETefcTNB0rm3Q6guTZTrxtkMzJNuTBgWvO5y+5k2gbEDGXA7WivizDFqcqOwZh3wW6dNgIxszLJ7QReV2czFBz0dR/1OPcd3sW0HogBZQqvM3NTO7X2oabivsM311u6YA1Q6JTX1k6XLZPSOrWOiBlmdnvGHwIx2DLJawduT6sMBcdBib9g4d31WibxYLEyhNueOb0gmxHHcWo901mYp8dzJ+LLLJPctnZ6gcoQ86l4AIABQ3H/Ax7pZCwWhF3sReeb07HEoAyL+y5A8bOKQOQUee2Z0z2lU+uZwh5fzp0BwDLpY2fq9cL2ezKaOZOpuO8QojOdkZHkdGbeF6gzenKaCCnMEwH49ifjr89Tr8fq7Om1WYUyLP7qEuN/FO+r792GFDwAAAAASUVORK5CYII=';

interface SidebarProps {
  type: 'admin-home' | 'admin-employee' | 'employee';
  employee?: Employee;
  checklist?: Checklist;
  currentPhaseIndex?: number;
  onPhaseChange?: (index: number) => void;
  onLogout?: () => void;
  checklists?: Checklist[];
}

function countSubtasks(checklist: Checklist): number {
  return checklist.phases.reduce(
    (acc, p) => acc + p.sections.reduce((sa, s) => sa + s.subtasks.length, 0),
    0
  );
}

export function Sidebar({
  type,
  employee,
  checklist,
  currentPhaseIndex = 0,
  onPhaseChange,
  onLogout,
  checklists,
}: SidebarProps) {
  const navigate = useNavigate();
  const location = useLocation();

  const total = checklist ? countSubtasks(checklist) : 0;
  const done = employee ? Object.values(employee.checked || {}).filter(Boolean).length : 0;

  return (
    <aside className={styles.sidebar}>
      <div className={styles.logoRow} onClick={() => type !== 'employee' && navigate('/')}>
        <img src={LOGO_SRC} alt="Mergado logo" className={styles.logoImg} />
        <span className={styles.logoText}>Mergado Onboarding</span>
      </div>

      {(type === 'admin-employee' || type === 'employee') && employee && (
        <>
          <div className={styles.employeeSection}>
            <div className={styles.avatar}>{employee.name.charAt(0).toUpperCase()}</div>
            <div className={styles.employeeName}>{employee.name}</div>
            <div className={styles.employeePosition}>{employee.position}</div>
            <div className={styles.progressWrap}>
              <ProgressBar done={done} total={total} />
              <span className={styles.progressPct}>
                {total === 0 ? '0' : Math.round((done / total) * 100)}%
              </span>
            </div>
          </div>

          {checklist && (
            <nav className={styles.phaseNav}>
              <div className={styles.sectionLabel}>Fáze</div>
              {checklist.phases.map((phase: Phase, idx: number) => (
                <button
                  key={phase.id}
                  className={`${styles.phaseBtn} ${idx === currentPhaseIndex ? styles.phaseBtnActive : ''}`}
                  onClick={() => onPhaseChange?.(idx)}
                >
                  <span className={styles.phaseLabel}>{phase.label}</span>
                  <span className={styles.phaseTitle}>{phase.title}</span>
                </button>
              ))}
            </nav>
          )}
        </>
      )}

      {type === 'admin-home' && (
        <>
          {checklists && (
            <nav className={styles.checklistNav}>
              <div className={styles.sectionLabel}>Checklisty</div>
              {checklists.map((cl) => (
                <button
                  key={cl.id}
                  className={`${styles.navBtn} ${location.pathname === '/admin/checklists' ? styles.navBtnActive : ''}`}
                  onClick={() => navigate('/admin/checklists')}
                >
                  {cl.name}
                </button>
              ))}
              <button
                className={styles.navBtn}
                onClick={() => navigate('/admin/checklists')}
              >
                + Spravovat checklisty
              </button>
            </nav>
          )}
        </>
      )}

      <div className={styles.spacer} />

      {type !== 'employee' && (
        <div className={styles.bottom}>
          <button className={styles.setupBtn} onClick={() => navigate('/setup')}>
            Nastavení
          </button>
          {onLogout && (
            <button className={styles.logoutBtn} onClick={onLogout}>
              Odhlásit se
            </button>
          )}
        </div>
      )}
    </aside>
  );
}
