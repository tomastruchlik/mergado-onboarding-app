import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { githubApi } from '../services/github';
import { useToast } from '../components/Toast';
import { Modal } from '../components/Modal';
import { EmployeeCard } from '../components/EmployeeCard';
import { Sidebar } from '../components/Sidebar';
import type { Employee, Checklist } from '../types';
import styles from './AdminHome.module.css';

function generateId(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

function generateToken(): string {
  return Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
}

export function AdminHome() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [checklists, setChecklists] = useState<Checklist[]>([]);
  const [loading, setLoading] = useState(true);

  const [showAddModal, setShowAddModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPosition, setNewPosition] = useState('');
  const [newChecklistId, setNewChecklistId] = useState('');
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [empRes, clRes] = await Promise.all([
        githubApi.getEmployees(),
        githubApi.getChecklists(),
      ]);
      setEmployees(Array.isArray(empRes.data) ? empRes.data : []);
      setChecklists(Array.isArray(clRes.data) ? clRes.data : []);
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Chyba při načítání dat', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAddEmployee = async () => {
    if (!newName.trim()) return;
    setSaving(true);
    try {
      const emp: Employee = {
        id: generateId(),
        name: newName.trim(),
        position: newPosition.trim(),
        checklistId: newChecklistId,
        publicToken: generateToken(),
        checked: {},
        createdAt: new Date().toISOString(),
      };
      const updated = [...employees, emp];
      await githubApi.saveEmployees(updated);
      setEmployees(updated);
      setShowAddModal(false);
      setNewName('');
      setNewPosition('');
      setNewChecklistId('');
      showToast('Zaměstnanec byl přidán');
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Chyba při ukládání', 'error');
    } finally {
      setSaving(false);
    }
  };

  const openAddModal = () => {
    setNewChecklistId(checklists[0]?.id || '');
    setShowAddModal(true);
  };

  return (
    <div className={styles.layout}>
      <Sidebar
        type="admin-home"
        checklists={checklists}
        onLogout={logout}
      />

      <main className={styles.main}>
        <div className={styles.content}>
          <div className={styles.topBar}>
            <h1>Profily zaměstnanců</h1>
            <button className="btn btn-primary" onClick={openAddModal}>
              + Přidat zaměstnance
            </button>
          </div>

          {loading ? (
            <div className={styles.loading}>Načítání…</div>
          ) : employees.length === 0 ? (
            <div className={styles.empty}>
              <div className={styles.emptyIcon}>👥</div>
              <p className={styles.emptyTitle}>Zatím žádní zaměstnanci</p>
              <p className={styles.emptyDesc}>Přidejte prvního zaměstnance a přiřaďte mu checklist.</p>
              <button className="btn btn-primary" onClick={openAddModal}>
                + Přidat zaměstnance
              </button>
            </div>
          ) : (
            <div className={styles.grid}>
              {employees.map((emp) => (
                <EmployeeCard
                  key={emp.id}
                  employee={emp}
                  checklist={checklists.find((cl) => cl.id === emp.checklistId)}
                />
              ))}
            </div>
          )}
        </div>
      </main>

      <Modal
        open={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Přidat zaměstnance"
      >
        <div className="form-group">
          <label>Jméno</label>
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Jana Nováková"
            autoFocus
          />
        </div>
        <div className="form-group">
          <label>Pozice</label>
          <input
            type="text"
            value={newPosition}
            onChange={(e) => setNewPosition(e.target.value)}
            placeholder="Frontend Developer"
          />
        </div>
        <div className="form-group">
          <label>Checklist</label>
          {checklists.length === 0 ? (
            <p className={styles.noChecklists}>
              Nejprve vytvořte checklist v sekci{' '}
              <button
                style={{ color: 'var(--ac)', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                onClick={() => { setShowAddModal(false); navigate('/admin/checklists'); }}
              >
                Správa checklistů
              </button>.
            </p>
          ) : (
            <div className={styles.checklistCards}>
              {checklists.map((cl) => (
                <div
                  key={cl.id}
                  className={`${styles.checklistCard} ${newChecklistId === cl.id ? styles.checklistCardSelected : ''}`}
                  onClick={() => setNewChecklistId(cl.id)}
                >
                  <div className={styles.checklistCardName}>{cl.name}</div>
                  <div className={styles.checklistCardCount}>
                    {cl.phases.length} fází
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className={styles.modalActions}>
          <button className="btn btn-secondary" onClick={() => setShowAddModal(false)}>
            Zrušit
          </button>
          <button
            className="btn btn-primary"
            onClick={handleAddEmployee}
            disabled={saving || !newName.trim() || checklists.length === 0}
          >
            {saving ? 'Ukládám…' : 'Vytvořit profil'}
          </button>
        </div>
      </Modal>
    </div>
  );
}
