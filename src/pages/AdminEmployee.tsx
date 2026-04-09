import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { githubApi } from '../services/github';
import { useToast } from '../components/Toast';
import { Sidebar } from '../components/Sidebar';
import { SectionCard } from '../components/SectionCard';
import { Modal } from '../components/Modal';
import type { Employee, Checklist } from '../types';
import styles from './AdminEmployee.module.css';

function countSubtasks(checklist: Checklist): number {
  return checklist.phases.reduce(
    (acc, p) => acc + p.sections.reduce((sa, s) => sa + s.subtasks.length, 0),
    0
  );
}

export function AdminEmployee() {
  const { id } = useParams<{ id: string }>();
  const { logout } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [employee, setEmployee] = useState<Employee | null>(null);
  const [checklists, setChecklists] = useState<Checklist[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPhaseIndex, setCurrentPhaseIndex] = useState(0);

  const [editingName, setEditingName] = useState(false);
  const [editName, setEditName] = useState('');
  const [editPosition, setEditPosition] = useState('');
  const [editingPosition, setEditingPosition] = useState(false);
  const [showChangeChecklist, setShowChangeChecklist] = useState(false);
  const [copied, setCopied] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [empRes, clRes] = await Promise.all([
        githubApi.getEmployees(),
        githubApi.getChecklists(),
      ]);
      const emps: Employee[] = Array.isArray(empRes.data) ? empRes.data : [];
      const cls: Checklist[] = Array.isArray(clRes.data) ? clRes.data : [];
      const emp = emps.find((e) => e.id === id) || null;
      setEmployee(emp);
      setChecklists(cls);
      if (emp) {
        setEditName(emp.name);
        setEditPosition(emp.position);
      }
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Chyba při načítání', 'error');
    } finally {
      setLoading(false);
    }
  }, [id, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const saveEmployee = async (updated: Employee) => {
    try {
      const empRes = await githubApi.getEmployees();
      const all: Employee[] = Array.isArray(empRes.data) ? empRes.data : [];
      const newAll = all.map((e) => (e.id === updated.id ? updated : e));
      await githubApi.saveEmployees(newAll);
      setEmployee(updated);
      showToast('Uloženo');
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Chyba při ukládání', 'error');
    }
  };

  const handleSaveName = () => {
    if (!employee) return;
    saveEmployee({ ...employee, name: editName });
    setEditingName(false);
  };

  const handleSavePosition = () => {
    if (!employee) return;
    saveEmployee({ ...employee, position: editPosition });
    setEditingPosition(false);
  };

  const handleDelete = async () => {
    if (!employee) return;
    if (!confirm(`Opravdu chcete smazat profil zaměstnance ${employee.name}?`)) return;
    try {
      const empRes = await githubApi.getEmployees();
      const all: Employee[] = Array.isArray(empRes.data) ? empRes.data : [];
      await githubApi.saveEmployees(all.filter((e) => e.id !== employee.id));
      showToast('Profil byl smazán');
      navigate('/');
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Chyba při mazání', 'error');
    }
  };

  const handleChangeChecklist = async (checklistId: string) => {
    if (!employee) return;
    await saveEmployee({ ...employee, checklistId, checked: {} });
    setCurrentPhaseIndex(0);
    setShowChangeChecklist(false);
  };

  const handleCopyLink = () => {
    if (!employee) return;
    const url = `${window.location.origin}${window.location.pathname.replace(/\/admin.*/, '')}#/employee/${employee.publicToken}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleOpenLink = () => {
    if (!employee) return;
    const url = `${window.location.origin}${window.location.pathname.replace(/\/admin.*/, '')}#/employee/${employee.publicToken}`;
    window.open(url, '_blank');
  };

  const checklist = employee ? checklists.find((cl) => cl.id === employee.checklistId) : null;
  const total = checklist ? countSubtasks(checklist) : 0;
  const done = employee ? Object.values(employee.checked || {}).filter(Boolean).length : 0;

  const phases = checklist?.phases || [];
  const currentPhase = phases[currentPhaseIndex] || null;

  if (loading) {
    return (
      <div className={styles.layout}>
        <div className={styles.loadingPage}>Načítání…</div>
      </div>
    );
  }

  if (!employee) {
    return (
      <div className={styles.layout}>
        <div className={styles.loadingPage}>Zaměstnanec nenalezen.</div>
      </div>
    );
  }

  const publicUrl = `${window.location.origin}${window.location.pathname.replace(/\/admin.*/, '')}#/employee/${employee.publicToken}`;

  return (
    <div className={styles.layout}>
      <Sidebar
        type="admin-employee"
        employee={employee}
        checklist={checklist || undefined}
        currentPhaseIndex={currentPhaseIndex}
        onPhaseChange={setCurrentPhaseIndex}
        onLogout={logout}
      />

      <main className={styles.main}>
        <div className={styles.content}>
          {/* Header */}
          <div className={styles.header}>
            <div className={styles.publicLinkRow}>
              <span className={styles.publicLinkLabel}>Veřejný odkaz:</span>
              <span className={styles.publicLinkUrl}>{publicUrl}</span>
              <button className="btn btn-secondary" onClick={handleCopyLink}>
                {copied ? 'Zkopírováno!' : 'Kopírovat odkaz'}
              </button>
              <button className="btn btn-secondary" onClick={handleOpenLink}>
                Otevřít
              </button>
            </div>
            <div className={styles.headerActions}>
              <button className="btn btn-secondary" onClick={() => setShowChangeChecklist(true)}>
                Změnit checklist
              </button>
              <button className="btn btn-danger" onClick={handleDelete}>
                Smazat profil
              </button>
            </div>
          </div>

          {/* Name / Position editor */}
          <div className={styles.profileEdit}>
            <div className={styles.editRow}>
              {editingName ? (
                <div className={styles.inlineEdit}>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    onBlur={handleSaveName}
                    onKeyDown={(e) => e.key === 'Enter' && handleSaveName()}
                    autoFocus
                  />
                </div>
              ) : (
                <h1 className={styles.empName}>
                  {employee.name}
                  <button className={styles.editBtn} onClick={() => setEditingName(true)}>
                    ✎
                  </button>
                </h1>
              )}
            </div>
            <div className={styles.editRow}>
              {editingPosition ? (
                <div className={styles.inlineEdit}>
                  <input
                    type="text"
                    value={editPosition}
                    onChange={(e) => setEditPosition(e.target.value)}
                    onBlur={handleSavePosition}
                    onKeyDown={(e) => e.key === 'Enter' && handleSavePosition()}
                    autoFocus
                  />
                </div>
              ) : (
                <p className={styles.empPosition}>
                  {employee.position || <em>Bez pozice</em>}
                  <button className={styles.editBtn} onClick={() => setEditingPosition(true)}>
                    ✎
                  </button>
                </p>
              )}
            </div>
          </div>

          {/* Stats */}
          <div className={styles.stats}>
            <div className={styles.statCard}>
              <div className={styles.statValue}>{phases.length}</div>
              <div className={styles.statLabel}>Počet fází</div>
            </div>
            <div className={styles.statCard}>
              <div className={styles.statValue}>{total}</div>
              <div className={styles.statLabel}>Počet úkolů</div>
            </div>
            <div className={styles.statCard}>
              <div className={styles.statValue}>{total === 0 ? '0' : Math.round((done / total) * 100)}%</div>
              <div className={styles.statLabel}>Splněno</div>
            </div>
          </div>

          {/* Phase display */}
          {currentPhase ? (
            <div className={styles.phase}>
              <div className={styles.phaseTopRow}>
                <span className={styles.phaseCounter}>
                  Fáze {currentPhaseIndex + 1} z {phases.length} – {currentPhase.label}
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
                      checked={employee.checked || {}}
                      onToggle={() => {}}
                      isAdmin={true}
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
              {checklist ? 'Tento checklist nemá žádné fáze.' : 'Žádný checklist není přiřazen.'}
            </div>
          )}
        </div>
      </main>

      <Modal
        open={showChangeChecklist}
        onClose={() => setShowChangeChecklist(false)}
        title="Změnit checklist"
      >
        <div className={styles.checklistList}>
          {checklists.map((cl) => (
            <div
              key={cl.id}
              className={`${styles.checklistOption} ${cl.id === employee.checklistId ? styles.checklistOptionActive : ''}`}
              onClick={() => handleChangeChecklist(cl.id)}
            >
              <span className={styles.checklistOptionName}>{cl.name}</span>
              {cl.id === employee.checklistId && <span className={styles.activeBadge}>Aktuální</span>}
            </div>
          ))}
        </div>
        <p className={styles.changeWarning}>
          Změnou checklistu dojde k resetování zaškrtnutých položek.
        </p>
      </Modal>
    </div>
  );
}
