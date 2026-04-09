import { useState, useCallback } from 'react';
import { githubApi } from '../services/github';
import type { Employee } from '../types';

export function useEmployee() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchEmployees = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await githubApi.getEmployees();
      setEmployees(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Chyba při načítání zaměstnanců');
    } finally {
      setLoading(false);
    }
  }, []);

  const saveEmployees = useCallback(async (data: Employee[]) => {
    await githubApi.saveEmployees(data);
    setEmployees(data);
  }, []);

  return { employees, setEmployees, loading, error, fetchEmployees, saveEmployees };
}
