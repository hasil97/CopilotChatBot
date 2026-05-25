import { McpConnector } from '../types';

export class AzureDevOpsConnector implements McpConnector {
  id = 'azure-devops';
  name = 'Azure DevOps';
  enabled = false;

  private _status: 'connected' | 'disconnected' | 'error' = 'disconnected';

  async connect(): Promise<void> {
    try {
      const res = await fetch('/api/devops/config', { credentials: 'include' });
      if (!res.ok) {
        this._status = 'error';
        return;
      }
      const data = await res.json();
      this.enabled = data.configured;
      this._status = data.configured ? 'connected' : 'disconnected';
    } catch {
      this._status = 'error';
    }
  }

  async disconnect(): Promise<void> {
    this._status = 'disconnected';
    this.enabled = false;
  }

  async getStatus(): Promise<'connected' | 'disconnected' | 'error'> {
    return this._status;
  }
}
