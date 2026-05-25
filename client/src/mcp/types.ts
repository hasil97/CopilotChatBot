/**
 * MCP (Model Context Protocol) connector interface.
 * Placeholder for future integrations with:
 * - Confluence
 * - Azure DevOps
 * - GitHub
 * - Jira
 * - SharePoint
 */

export interface McpConnector {
  id: string;
  name: string;
  enabled: boolean;
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  getStatus(): Promise<'connected' | 'disconnected' | 'error'>;
}

export interface McpToolDefinition {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
}

export interface McpResource {
  uri: string;
  name: string;
  mimeType?: string;
}

// Placeholder connector IDs for future implementation
export const MCP_CONNECTOR_IDS = {
  CONFLUENCE: 'confluence',
  AZURE_DEVOPS: 'azure-devops',
  GITHUB: 'github',
  JIRA: 'jira',
  SHAREPOINT: 'sharepoint',
} as const;
