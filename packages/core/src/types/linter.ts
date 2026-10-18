export interface ArchitectureLintIssue {
  id: string;
  severity: 'error' | 'warning' | 'info';
  title: string;
  description: string;
  affectedEntityId?: string;
}
