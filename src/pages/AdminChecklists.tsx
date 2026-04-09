import { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '../hooks/useAuth';
import { githubApi } from '../services/github';
import { useToast } from '../components/Toast';
import { Sidebar } from '../components/Sidebar';
import type { Checklist, Phase, Section, Subtask, Link } from '../types';
import styles from './AdminChecklists.module.css';

function generateId(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

export function AdminChecklists() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [checklists, setChecklists] = useState<Checklist[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await githubApi.getChecklists();
      const list = Array.isArray(data) ? data : [];
      setChecklists(list);
      setSelectedId((prev) => (!prev && list.length > 0 ? list[0].id : prev));
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Chyba při načítání', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadData();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const debouncedSave = useCallback(
    (updated: Checklist[]) => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(async () => {
        setSaving(true);
        try {
          await githubApi.saveChecklists(updated);
          showToast('Uloženo');
        } catch (e) {
          showToast(e instanceof Error ? e.message : 'Chyba při ukládání', 'error');
        } finally {
          setSaving(false);
        }
      }, 500);
    },
    [showToast]
  );

  const updateChecklists = useCallback(
    (updated: Checklist[]) => {
      setChecklists(updated);
      debouncedSave(updated);
    },
    [debouncedSave]
  );

  const selected = checklists.find((cl) => cl.id === selectedId) || null;

  const addChecklist = () => {
    const cl: Checklist = { id: generateId(), name: 'Nový checklist', phases: [] };
    const updated = [...checklists, cl];
    setChecklists(updated);
    setSelectedId(cl.id);
    debouncedSave(updated);
  };

  const deleteChecklist = async (id: string) => {
    const updated = checklists.filter((cl) => cl.id !== id);
    setChecklists(updated);
    setSelectedId(updated[0]?.id || null);
    debouncedSave(updated);
  };

  const updateSelected = (patch: Partial<Checklist>) => {
    if (!selectedId) return;
    const updated = checklists.map((cl) =>
      cl.id === selectedId ? { ...cl, ...patch } : cl
    );
    updateChecklists(updated);
  };

  // ---- Phase operations ----
  const addPhase = () => {
    if (!selected) return;
    const phase: Phase = {
      id: generateId(),
      label: `Den ${selected.phases.length + 1}`,
      title: 'Nová fáze',
      desc: '',
      sections: [],
    };
    updateSelected({ phases: [...selected.phases, phase] });
  };

  const updatePhase = (phaseId: string, patch: Partial<Phase>) => {
    if (!selected) return;
    updateSelected({
      phases: selected.phases.map((p) => (p.id === phaseId ? { ...p, ...patch } : p)),
    });
  };

  const deletePhase = (phaseId: string) => {
    if (!selected) return;
    updateSelected({ phases: selected.phases.filter((p) => p.id !== phaseId) });
  };

  const movePhase = (phaseId: string, dir: -1 | 1) => {
    if (!selected) return;
    const phases = [...selected.phases];
    const idx = phases.findIndex((p) => p.id === phaseId);
    const newIdx = idx + dir;
    if (newIdx < 0 || newIdx >= phases.length) return;
    [phases[idx], phases[newIdx]] = [phases[newIdx], phases[idx]];
    updateSelected({ phases });
  };

  // ---- Section operations ----
  const addSection = (phaseId: string) => {
    if (!selected) return;
    const section: Section = {
      id: generateId(),
      title: 'Nová sekce',
      order: 0,
      subtasks: [],
    };
    const phases = selected.phases.map((p) => {
      if (p.id !== phaseId) return p;
      const secs = [...p.sections, { ...section, order: p.sections.length }];
      return { ...p, sections: secs };
    });
    updateSelected({ phases });
  };

  const updateSection = (phaseId: string, sectionId: string, patch: Partial<Section>) => {
    if (!selected) return;
    const phases = selected.phases.map((p) => {
      if (p.id !== phaseId) return p;
      return {
        ...p,
        sections: p.sections.map((s) => (s.id === sectionId ? { ...s, ...patch } : s)),
      };
    });
    updateSelected({ phases });
  };

  const deleteSection = (phaseId: string, sectionId: string) => {
    if (!selected) return;
    const phases = selected.phases.map((p) => {
      if (p.id !== phaseId) return p;
      return { ...p, sections: p.sections.filter((s) => s.id !== sectionId) };
    });
    updateSelected({ phases });
  };

  const moveSection = (phaseId: string, sectionId: string, dir: -1 | 1) => {
    if (!selected) return;
    const phases = selected.phases.map((p) => {
      if (p.id !== phaseId) return p;
      const secs = [...p.sections].sort((a, b) => a.order - b.order);
      const idx = secs.findIndex((s) => s.id === sectionId);
      const newIdx = idx + dir;
      if (newIdx < 0 || newIdx >= secs.length) return p;
      [secs[idx], secs[newIdx]] = [secs[newIdx], secs[idx]];
      const reordered = secs.map((s, i) => ({ ...s, order: i }));
      return { ...p, sections: reordered };
    });
    updateSelected({ phases });
  };

  // ---- Subtask operations ----
  const addSubtask = (phaseId: string, sectionId: string) => {
    if (!selected) return;
    const phases = selected.phases.map((p) => {
      if (p.id !== phaseId) return p;
      return {
        ...p,
        sections: p.sections.map((s) => {
          if (s.id !== sectionId) return s;
          const sub: Subtask = {
            id: generateId(),
            title: 'Nový úkol',
            order: s.subtasks.length,
            links: [],
          };
          return { ...s, subtasks: [...s.subtasks, sub] };
        }),
      };
    });
    updateSelected({ phases });
  };

  const updateSubtask = (
    phaseId: string,
    sectionId: string,
    subtaskId: string,
    patch: Partial<Subtask>
  ) => {
    if (!selected) return;
    const phases = selected.phases.map((p) => {
      if (p.id !== phaseId) return p;
      return {
        ...p,
        sections: p.sections.map((s) => {
          if (s.id !== sectionId) return s;
          return {
            ...s,
            subtasks: s.subtasks.map((st) =>
              st.id === subtaskId ? { ...st, ...patch } : st
            ),
          };
        }),
      };
    });
    updateSelected({ phases });
  };

  const deleteSubtask = (phaseId: string, sectionId: string, subtaskId: string) => {
    if (!selected) return;
    const phases = selected.phases.map((p) => {
      if (p.id !== phaseId) return p;
      return {
        ...p,
        sections: p.sections.map((s) => {
          if (s.id !== sectionId) return s;
          return { ...s, subtasks: s.subtasks.filter((st) => st.id !== subtaskId) };
        }),
      };
    });
    updateSelected({ phases });
  };

  const moveSubtask = (
    phaseId: string,
    sectionId: string,
    subtaskId: string,
    dir: -1 | 1
  ) => {
    if (!selected) return;
    const phases = selected.phases.map((p) => {
      if (p.id !== phaseId) return p;
      return {
        ...p,
        sections: p.sections.map((s) => {
          if (s.id !== sectionId) return s;
          const subs = [...s.subtasks].sort((a, b) => a.order - b.order);
          const idx = subs.findIndex((st) => st.id === subtaskId);
          const newIdx = idx + dir;
          if (newIdx < 0 || newIdx >= subs.length) return s;
          [subs[idx], subs[newIdx]] = [subs[newIdx], subs[idx]];
          const reordered = subs.map((st, i) => ({ ...st, order: i }));
          return { ...s, subtasks: reordered };
        }),
      };
    });
    updateSelected({ phases });
  };

  // ---- Link operations ----
  const addLink = (phaseId: string, sectionId: string, subtaskId: string) => {
    if (!selected) return;
    const link: Link = { id: generateId(), label: 'Odkaz', url: '' };
    const phases = selected.phases.map((p) => {
      if (p.id !== phaseId) return p;
      return {
        ...p,
        sections: p.sections.map((s) => {
          if (s.id !== sectionId) return s;
          return {
            ...s,
            subtasks: s.subtasks.map((st) => {
              if (st.id !== subtaskId) return st;
              return { ...st, links: [...st.links, link] };
            }),
          };
        }),
      };
    });
    updateSelected({ phases });
  };

  const updateLink = (
    phaseId: string,
    sectionId: string,
    subtaskId: string,
    linkId: string,
    patch: Partial<Link>
  ) => {
    if (!selected) return;
    const phases = selected.phases.map((p) => {
      if (p.id !== phaseId) return p;
      return {
        ...p,
        sections: p.sections.map((s) => {
          if (s.id !== sectionId) return s;
          return {
            ...s,
            subtasks: s.subtasks.map((st) => {
              if (st.id !== subtaskId) return st;
              return {
                ...st,
                links: st.links.map((l) => (l.id === linkId ? { ...l, ...patch } : l)),
              };
            }),
          };
        }),
      };
    });
    updateSelected({ phases });
  };

  const deleteLink = (
    phaseId: string,
    sectionId: string,
    subtaskId: string,
    linkId: string
  ) => {
    if (!selected) return;
    const phases = selected.phases.map((p) => {
      if (p.id !== phaseId) return p;
      return {
        ...p,
        sections: p.sections.map((s) => {
          if (s.id !== sectionId) return s;
          return {
            ...s,
            subtasks: s.subtasks.map((st) => {
              if (st.id !== subtaskId) return st;
              return { ...st, links: st.links.filter((l) => l.id !== linkId) };
            }),
          };
        }),
      };
    });
    updateSelected({ phases });
  };

  const [expandedPhases, setExpandedPhases] = useState<Set<string>>(new Set());

  const togglePhase = (phaseId: string) => {
    setExpandedPhases((prev) => {
      const next = new Set(prev);
      if (next.has(phaseId)) next.delete(phaseId);
      else next.add(phaseId);
      return next;
    });
  };

  return (
    <div className={styles.layout}>
      <Sidebar
        type="admin-home"
        checklists={checklists}
        onLogout={logout}
      />

      <div className={styles.panels}>
        {/* Left panel */}
        <div className={styles.leftPanel}>
          <div className={styles.leftHeader}>
            <span className={styles.leftTitle}>Checklisty</span>
            {saving && <span className={styles.savingBadge}>Ukládám…</span>}
          </div>
          {loading ? (
            <div className={styles.loadingSmall}>Načítání…</div>
          ) : (
            <>
              {checklists.map((cl) => (
                <div
                  key={cl.id}
                  className={`${styles.clItem} ${selectedId === cl.id ? styles.clItemActive : ''}`}
                  onClick={() => setSelectedId(cl.id)}
                >
                  <span className={styles.clName}>{cl.name}</span>
                  <button
                    className={styles.deleteBtn}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (confirm(`Smazat checklist "${cl.name}"?`)) deleteChecklist(cl.id);
                    }}
                    title="Smazat"
                  >
                    ✕
                  </button>
                </div>
              ))}
              <button className={styles.addClBtn} onClick={addChecklist}>
                + Nový checklist
              </button>
            </>
          )}
        </div>

        {/* Right panel */}
        <div className={styles.rightPanel}>
          {!selected ? (
            <div className={styles.noSelected}>
              <p>Vyberte nebo vytvořte checklist</p>
            </div>
          ) : (
            <>
              <div className={styles.clNameEdit}>
                <input
                  type="text"
                  value={selected.name}
                  onChange={(e) => updateSelected({ name: e.target.value })}
                  className={styles.clNameInput}
                  placeholder="Název checklistu"
                />
              </div>

              <div className={styles.phasesList}>
                {selected.phases.map((phase, phaseIdx) => (
                  <div key={phase.id} className={styles.phaseBlock}>
                    <div className={styles.phaseHeader}>
                      <button
                        className={styles.expandBtn}
                        onClick={() => togglePhase(phase.id)}
                      >
                        {expandedPhases.has(phase.id) ? '▾' : '▸'}
                      </button>
                      <div className={styles.phaseHeaderFields}>
                        <input
                          type="text"
                          value={phase.label}
                          onChange={(e) => updatePhase(phase.id, { label: e.target.value })}
                          className={styles.phaseLabelInput}
                          placeholder="Štítek (Den 1)"
                        />
                        <input
                          type="text"
                          value={phase.title}
                          onChange={(e) => updatePhase(phase.id, { title: e.target.value })}
                          className={styles.phaseTitleInput}
                          placeholder="Název fáze"
                        />
                      </div>
                      <div className={styles.phaseActions}>
                        <button
                          className={styles.iconBtn}
                          onClick={() => movePhase(phase.id, -1)}
                          disabled={phaseIdx === 0}
                          title="Nahoru"
                        >↑</button>
                        <button
                          className={styles.iconBtn}
                          onClick={() => movePhase(phase.id, 1)}
                          disabled={phaseIdx === selected.phases.length - 1}
                          title="Dolů"
                        >↓</button>
                        <button
                          className={`${styles.iconBtn} ${styles.iconBtnDanger}`}
                          onClick={() => {
                            if (confirm(`Smazat fázi "${phase.title}"?`)) deletePhase(phase.id);
                          }}
                          title="Smazat fázi"
                        >✕</button>
                      </div>
                    </div>

                    {expandedPhases.has(phase.id) && (
                      <div className={styles.phaseBody}>
                        <div className="form-group">
                          <label>Popis fáze</label>
                          <textarea
                            value={phase.desc}
                            onChange={(e) => updatePhase(phase.id, { desc: e.target.value })}
                            rows={2}
                            placeholder="Stručný popis fáze"
                            className={styles.descTextarea}
                          />
                        </div>

                        <div className={styles.sectionsList}>
                          {[...phase.sections]
                            .sort((a, b) => a.order - b.order)
                            .map((section, secIdx) => (
                              <div key={section.id} className={styles.sectionBlock}>
                                <div className={styles.sectionHeader}>
                                  <input
                                    type="text"
                                    value={section.title}
                                    onChange={(e) =>
                                      updateSection(phase.id, section.id, { title: e.target.value })
                                    }
                                    className={styles.sectionTitleInput}
                                    placeholder="Název sekce"
                                  />
                                  <div className={styles.sectionActions}>
                                    <button
                                      className={styles.iconBtn}
                                      onClick={() => moveSection(phase.id, section.id, -1)}
                                      disabled={secIdx === 0}
                                    >↑</button>
                                    <button
                                      className={styles.iconBtn}
                                      onClick={() => moveSection(phase.id, section.id, 1)}
                                      disabled={secIdx === phase.sections.length - 1}
                                    >↓</button>
                                    <button
                                      className={`${styles.iconBtn} ${styles.iconBtnDanger}`}
                                      onClick={() => {
                                        if (confirm(`Smazat sekci "${section.title}"?`)) deleteSection(phase.id, section.id);
                                      }}
                                    >✕</button>
                                  </div>
                                </div>

                                <div className={styles.subtasksList}>
                                  {[...section.subtasks]
                                    .sort((a, b) => a.order - b.order)
                                    .map((sub, subIdx) => (
                                      <div key={sub.id} className={styles.subtaskBlock}>
                                        <div className={styles.subtaskHeader}>
                                          <div className={styles.subtaskDot} />
                                          <input
                                            type="text"
                                            value={sub.title}
                                            onChange={(e) =>
                                              updateSubtask(phase.id, section.id, sub.id, {
                                                title: e.target.value,
                                              })
                                            }
                                            className={styles.subtaskInput}
                                            placeholder="Název úkolu"
                                          />
                                          <div className={styles.subtaskActions}>
                                            <button
                                              className={styles.iconBtn}
                                              onClick={() => moveSubtask(phase.id, section.id, sub.id, -1)}
                                              disabled={subIdx === 0}
                                            >↑</button>
                                            <button
                                              className={styles.iconBtn}
                                              onClick={() => moveSubtask(phase.id, section.id, sub.id, 1)}
                                              disabled={subIdx === section.subtasks.length - 1}
                                            >↓</button>
                                            <button
                                              className={`${styles.iconBtn} ${styles.iconBtnDanger}`}
                                              onClick={() =>
                                                deleteSubtask(phase.id, section.id, sub.id)
                                              }
                                            >✕</button>
                                          </div>
                                        </div>

                                        <div className={styles.linksList}>
                                          {sub.links.map((link) => (
                                            <div key={link.id} className={styles.linkRow}>
                                              <input
                                                type="text"
                                                value={link.label}
                                                onChange={(e) =>
                                                  updateLink(phase.id, section.id, sub.id, link.id, {
                                                    label: e.target.value,
                                                  })
                                                }
                                                className={styles.linkLabelInput}
                                                placeholder="Název"
                                              />
                                              <input
                                                type="url"
                                                value={link.url}
                                                onChange={(e) =>
                                                  updateLink(phase.id, section.id, sub.id, link.id, {
                                                    url: e.target.value,
                                                  })
                                                }
                                                className={styles.linkUrlInput}
                                                placeholder="https://…"
                                              />
                                              <button
                                                className={`${styles.iconBtn} ${styles.iconBtnDanger}`}
                                                onClick={() =>
                                                  deleteLink(phase.id, section.id, sub.id, link.id)
                                                }
                                              >✕</button>
                                            </div>
                                          ))}
                                          <button
                                            className={styles.addLinkBtn}
                                            onClick={() => addLink(phase.id, section.id, sub.id)}
                                          >
                                            + Přidat odkaz
                                          </button>
                                        </div>
                                      </div>
                                    ))}
                                  <button
                                    className={styles.addSubtaskBtn}
                                    onClick={() => addSubtask(phase.id, section.id)}
                                  >
                                    + Přidat podúlohu
                                  </button>
                                </div>
                              </div>
                            ))}
                          <button
                            className={styles.addSectionBtn}
                            onClick={() => addSection(phase.id)}
                          >
                            + Přidat sekci
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <button className="btn btn-secondary" onClick={addPhase} style={{ marginTop: 12 }}>
                + Přidat fázi
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
