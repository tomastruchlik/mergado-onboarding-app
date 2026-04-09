import { useState, useCallback } from 'react';
import { githubApi } from '../services/github';
import type { Checklist } from '../types';

export function useChecklist() {
  const [checklists, setChecklists] = useState<Checklist[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchChecklists = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await githubApi.getChecklists();
      setChecklists(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Chyba při načítání checklistů');
    } finally {
      setLoading(false);
    }
  }, []);

  const saveChecklists = useCallback(async (data: Checklist[]) => {
    await githubApi.saveChecklists(data);
    setChecklists(data);
  }, []);

  return { checklists, setChecklists, loading, error, fetchChecklists, saveChecklists };
}
