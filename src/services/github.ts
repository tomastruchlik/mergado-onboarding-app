import type { Checklist, Employee, GitHubConfig } from '../types';

const CACHE: Record<string, string> = {};

function getConfig(): GitHubConfig | null {
  const raw = localStorage.getItem('gh_config');
  if (!raw) return null;
  try {
    return JSON.parse(raw) as GitHubConfig;
  } catch {
    return null;
  }
}

async function readFile(path: string): Promise<{ data: unknown; sha: string }> {
  const config = getConfig();
  if (!config) throw new Error('GitHub not configured');

  const url = `https://api.github.com/repos/${config.owner}/${config.repo}/contents/${path}?ref=${config.branch}`;
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${config.token}`,
      Accept: 'application/vnd.github+json',
    },
  });

  if (res.status === 404) {
    // File doesn't exist yet, return empty array
    return { data: [], sha: '' };
  }

  if (!res.ok) {
    throw new Error(`GitHub read error: ${res.status} ${res.statusText}`);
  }

  const json = await res.json();
  const sha: string = json.sha;
  CACHE[path] = sha;

  const decoded = atob(json.content.replace(/\n/g, ''));
  const data = JSON.parse(decoded);
  return { data, sha };
}

async function writeFile(path: string, data: unknown, message: string): Promise<void> {
  const config = getConfig();
  if (!config) throw new Error('GitHub not configured');

  const content = btoa(unescape(encodeURIComponent(JSON.stringify(data, null, 2))));
  const sha = CACHE[path] || undefined;

  const url = `https://api.github.com/repos/${config.owner}/${config.repo}/contents/${path}`;

  const body: Record<string, unknown> = {
    message,
    content,
    branch: config.branch,
  };

  if (sha) {
    body.sha = sha;
  }

  const res = await fetch(url, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${config.token}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (res.status === 409) {
    // Conflict - re-fetch to get current SHA and retry
    const current = await readFile(path);
    CACHE[path] = current.sha;
    const retryBody = { ...body, sha: current.sha };
    const retryRes = await fetch(url, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${config.token}`,
        Accept: 'application/vnd.github+json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(retryBody),
    });
    if (!retryRes.ok) {
      throw new Error(`GitHub write retry error: ${retryRes.status} ${retryRes.statusText}`);
    }
    const retryJson = await retryRes.json();
    if (retryJson.content?.sha) {
      CACHE[path] = retryJson.content.sha;
    }
    return;
  }

  if (!res.ok) {
    throw new Error(`GitHub write error: ${res.status} ${res.statusText}`);
  }

  const json = await res.json();
  if (json.content?.sha) {
    CACHE[path] = json.content.sha;
  }
}

export const githubApi = {
  getChecklists: (): Promise<{ data: Checklist[]; sha: string }> =>
    readFile('data/checklists.json') as Promise<{ data: Checklist[]; sha: string }>,
  saveChecklists: (data: Checklist[]): Promise<void> =>
    writeFile('data/checklists.json', data, 'Update checklists'),
  getEmployees: (): Promise<{ data: Employee[]; sha: string }> =>
    readFile('data/employees.json') as Promise<{ data: Employee[]; sha: string }>,
  saveEmployees: (data: Employee[]): Promise<void> =>
    writeFile('data/employees.json', data, 'Update employees'),
  isConfigured: (): boolean => !!localStorage.getItem('gh_config'),
  getConfig,
  saveConfig: (config: GitHubConfig): void =>
    localStorage.setItem('gh_config', JSON.stringify(config)),
};
