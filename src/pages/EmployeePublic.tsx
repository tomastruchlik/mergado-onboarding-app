import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { githubApi } from '../services/github';
import { Sidebar } from '../components/Sidebar';
import { SectionCard } from '../components/SectionCard';
import type { Employee, Checklist } from '../types';
import styles from './EmployeePublic.module.css';

function countSubtasks(checklist: Checklist): number {
  return checklist.phases.reduce(
    (acc, p) => acc + p.sections.reduce((sa, s) => sa + s.subtasks.length, 0),
    0
  );
}

export function EmployeePublic() {
  const { publicToken } = useParams<{ publicToken: string }>();

  const [employee, setEmployee] = useState<Employee | null>(null);
  const [checklist, setChecklist] = useState<Checklist | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [loading, setLoading] = useState(true);
  const [currentPhaseIndex, setCurrentPhaseIndex] = useState(0);
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  const localKey = `checked_${publicToken}`;

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      // Load from local storage first (offline-first)
      const local = localStorage.getItem(localKey);
      const localChecked: Record<string, boolean> = local ? JSON.parse(local) : {};

      if (githubApi.isConfigured()) {
        const [empRes, clRes] = await Promise.all([
          githubApi.getEmployees(),
          githubApi.getChecklists(),
        ]);
        const emps: Employee[] = Array.isArray(empRes.data) ? empRes.data : [];
        const cls: Checklist[] = Array.isArray(clRes.data) ? clRes.data : [];

        const emp = emps.find((e) => e.publicToken === publicToken) || null;
        if (!emp) {
          setNotFound(true);
          return;
        }

        const cl = cls.find((c) => c.id === emp.checklistId) || null;
        setEmployee(emp);
        setChecklist(cl);

        // Merge: GitHub is source of truth, then supplement with local
        const merged = { ...localChecked, ...emp.checked };
        setChecked(merged);
        localStorage.setItem(localKey, JSON.stringify(merged));
      } else {
        // No GitHub config - work locally only
        setChecked(localChecked);
        setNotFound(true); // Can't find employee without GitHub
      }
    } catch {
      // On error, fall back to local
      const local = localStorage.getItem(localKey);
      if (local) {
        setChecked(JSON.parse(local));
      }
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  }, [publicToken, localKey]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleToggle = useCallback(
    async (subtaskId: string) => {
      if (!employee) return;

      const newChecked = { ...checked, [subtaskId]: !checked[subtaskId] };
      setChecked(newChecked);
      localStorage.setItem(localKey, JSON.stringify(newChecked));

      // Try to save to GitHub if configured
      if (githubApi.isConfigured()) {
        try {
          const empRes = await githubApi.getEmployees();
          const all: Employee[] = Array.isArray(empRes.data) ? empRes.data : [];
          const updated = all.map((e) =>
            e.id === employee.id ? { ...e, checked: newChecked } : e
          );
          await githubApi.saveEmployees(updated);
          setEmployee((prev) => (prev ? { ...prev, checked: newChecked } : prev));
        } catch {
          // Silently skip - data stays in localStorage
        }
      }
    },
    [checked, employee, localKey]
  );

  if (loading) {
    return (
      <div className={styles.loadingPage}>
        <div className={styles.loadingSpinner} />
        <p>Načítání…</p>
      </div>
    );
  }

  if (notFound || !employee || !checklist) {
    return (
      <div className={styles.errorPage}>
        <div className={styles.errorCard}>
          <div className={styles.errorIcon}>🔗</div>
          <h2>Odkaz není platný</h2>
          <p>Tento odkaz není platný nebo vypršel.</p>
        </div>
      </div>
    );
  }

  const phases = checklist.phases;
  const currentPhase = phases[currentPhaseIndex] || null;
  const total = countSubtasks(checklist);
  const done = Object.values(checked).filter(Boolean).length;

  return (
    <div className={styles.layout}>
      <Sidebar
        type="employee"
        employee={{ ...employee, checked }}
        checklist={checklist}
        currentPhaseIndex={currentPhaseIndex}
        onPhaseChange={setCurrentPhaseIndex}
      />

      <main className={styles.main}>
        <div className={styles.content}>
          {currentPhase ? (
            <div className={styles.phase}>
              <div className={styles.phaseTopRow}>
                <span className={styles.phaseCounter}>
                  Fáze {currentPhaseIndex + 1} z {phases.length} – {currentPhase.label}
                </span>
                <span className={styles.progressBadge}>
                  {done}/{total} splněno
                </span>
              </div>
              <h2 className={styles.phaseTitle}>{currentPhase.title}</h2>
              {currentPhase.desc && (
                <p className={styles.phaseDesc}>{currentPhase.desc}</p>
              )}

              <div className={styles.sections}>
                {[...currentPhase.sections]
                  .sort((a, b) => a.order - b.order)
                  .map((section) => (
                    <SectionCard
                      key={section.id}
                      section={section}
                      checked={checked}
                      onToggle={handleToggle}
                      isAdmin={false}
                    />
                  ))}
              </div>

              <div className={styles.phaseNav}>
                <button
                  className="btn btn-secondary"
                  onClick={() => setCurrentPhaseIndex((i) => i - 1)}
                  disabled={currentPhaseIndex === 0}
                >
                  ← Předchozí
                </button>
                <span className={styles.phaseCounter2}>
                  {currentPhaseIndex + 1} / {phases.length}
                </span>
                <button
                  className="btn btn-secondary"
                  onClick={() => setCurrentPhaseIndex((i) => i + 1)}
                  disabled={currentPhaseIndex === phases.length - 1}
                >
                  Další →
                </button>
              </div>
            </div>
          ) : (
            <div className={styles.noPhase}>
              Váš checklist zatím nemá žádné fáze.
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
