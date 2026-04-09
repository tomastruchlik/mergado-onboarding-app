export interface Link {
  id: string;
  label: string;
  url: string;
}

export interface Subtask {
  id: string;
  title: string;
  order: number;
  links: Link[];
}

export interface Section {
  id: string;
  title: string;
  order: number;
  subtasks: Subtask[];
}

export interface Phase {
  id: string;
  label: string;
  title: string;
  desc: string;
  sections: Section[];
}

export interface Checklist {
  id: string;
  name: string;
  phases: Phase[];
}

export interface Employee {
  id: string;
  name: string;
  position: string;
  checklistId: string;
  publicToken: string;
  checked: Record<string, boolean>;
  createdAt: string;
}

export interface GitHubConfig {
  owner: string;
  repo: string;
  branch: string;
  token: string;
}
