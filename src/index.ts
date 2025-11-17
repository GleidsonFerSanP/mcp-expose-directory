#!/usr/bin/env node

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { promises as fs } from 'fs';
import { join, resolve, relative, basename, dirname } from 'path';
import { stat, readdir } from 'fs/promises';
import type { CallToolResult, ReadResourceResult } from '@modelcontextprotocol/sdk/types.js';

/**
 * Configuração de diretórios compartilhados
 */
interface SharedDirectory {
  path: string;
  name?: string;
  description?: string;
  includeHidden?: boolean;
  maxDepth?: number;
  excludePatterns?: string[];
}

/**
 * Classe principal do servidor MCP Directory Share
 */
class DirectoryShareServer {
  private server: McpServer;
  private sharedDirectories: SharedDirectory[] = [];

  constructor() {
    this.server = new McpServer({
      name: 'mcp-directory-share',
      version: '1.0.0',
    });

    this.setupTools();
    this.setupResources();
  }

  /**
   * Configura as ferramentas (tools) do servidor MCP
   */
  private setupTools(): void {
    // Tool para adicionar diretório compartilhado
    this.server.registerTool(
      'add_shared_directory',
      {
        title: 'Adicionar Diretório Compartilhado',
        description: 'Adiciona um diretório à lista de diretórios compartilhados',
        inputSchema: {
          path: z.string().describe('Caminho absoluto para o diretório'),
          name: z.string().optional().describe('Nome amigável para o diretório'),
          description: z.string().optional().describe('Descrição do diretório'),
          includeHidden: z.boolean().default(false).describe('Incluir arquivos e pastas ocultos'),
          maxDepth: z.number().optional().describe('Profundidade máxima de busca'),
          excludePatterns: z.array(z.string()).optional().describe('Padrões de arquivos a excluir (glob)')
        }
      },
      async ({ path, name, description, includeHidden, maxDepth, excludePatterns }: {
        path: string;
        name?: string;
        description?: string;
        includeHidden?: boolean;
        maxDepth?: number;
        excludePatterns?: string[];
      }): Promise<CallToolResult> => {
        try {
          const resolvedPath = resolve(path);
          const dirStats = await stat(resolvedPath);
          
          if (!dirStats.isDirectory()) {
            throw new Error(`O caminho ${resolvedPath} não é um diretório válido`);
          }

          const sharedDir: SharedDirectory = {
            path: resolvedPath,
            name: name || basename(resolvedPath),
            description,
            includeHidden,
            maxDepth,
            excludePatterns
          };

          // Verifica se o diretório já está compartilhado
          const existingIndex = this.sharedDirectories.findIndex(dir => dir.path === resolvedPath);
          if (existingIndex >= 0) {
            this.sharedDirectories[existingIndex] = sharedDir;
          } else {
            this.sharedDirectories.push(sharedDir);
          }

          return {
            content: [
              {
                type: 'text',
                text: `Diretório adicionado com sucesso: ${sharedDir.name} (${resolvedPath})`
              }
            ]
          };
        } catch (error) {
          return {
            content: [
              {
                type: 'text',
                text: `Erro ao adicionar diretório: ${error instanceof Error ? error.message : String(error)}`
              }
            ],
            isError: true
          };
        }
      }
    );

    // Tool para remover diretório compartilhado
    this.server.registerTool(
      'remove_shared_directory',
      {
        title: 'Remover Diretório Compartilhado',
        description: 'Remove um diretório da lista de diretórios compartilhados',
        inputSchema: {
          path: z.string().describe('Caminho do diretório a ser removido')
        }
      },
      async ({ path }: { path: string }): Promise<CallToolResult> => {
        const resolvedPath = resolve(path);
        const initialLength = this.sharedDirectories.length;
        
        this.sharedDirectories = this.sharedDirectories.filter(dir => dir.path !== resolvedPath);
        
        if (this.sharedDirectories.length < initialLength) {
          return {
            content: [
              {
                type: 'text',
                text: `Diretório removido com sucesso: ${resolvedPath}`
              }
            ]
          };
        } else {
          return {
            content: [
              {
                type: 'text',
                text: `Diretório não encontrado na lista de compartilhados: ${resolvedPath}`
              }
            ]
          };
        }
      }
    );

    // Tool para listar diretórios compartilhados
    this.server.registerTool(
      'list_shared_directories',
      {
        title: 'Listar Diretórios Compartilhados',
        description: 'Lista todos os diretórios compartilhados configurados',
        inputSchema: {}
      },
      async (): Promise<CallToolResult> => {
        const directoriesList = this.sharedDirectories.map(dir => ({
          name: dir.name,
          path: dir.path,
          description: dir.description || 'Sem descrição',
          includeHidden: dir.includeHidden || false,
          maxDepth: dir.maxDepth || 'Ilimitado',
          excludePatterns: dir.excludePatterns || []
        }));

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(directoriesList, null, 2)
            }
          ]
        };
      }
    );

    // Tool para listar conteúdo de diretório
    this.server.registerTool(
      'list_directory_contents',
      {
        title: 'Listar Conteúdo do Diretório',
        description: 'Lista o conteúdo de um diretório compartilhado',
        inputSchema: {
          path: z.string().describe('Caminho do diretório'),
          recursive: z.boolean().default(false).describe('Busca recursiva'),
          showHidden: z.boolean().default(false).describe('Mostrar arquivos ocultos'),
          maxDepth: z.number().optional().describe('Profundidade máxima (apenas para busca recursiva)')
        }
      },
      async ({ path, recursive, showHidden, maxDepth }: {
        path: string;
        recursive?: boolean;
        showHidden?: boolean;
        maxDepth?: number;
      }): Promise<CallToolResult> => {
        try {
          const resolvedPath = resolve(path);
          
          // Verifica se o diretório está na lista de compartilhados
          const sharedDir = this.sharedDirectories.find(dir => 
            resolvedPath === dir.path || resolvedPath.startsWith(dir.path + '/')
          );
          
          if (!sharedDir) {
            throw new Error('Diretório não está na lista de compartilhados');
          }

          const contents = await this.getDirectoryContents(
            resolvedPath, 
            recursive, 
            showHidden || sharedDir.includeHidden, 
            maxDepth || sharedDir.maxDepth,
            sharedDir.excludePatterns
          );

          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify(contents, null, 2)
              }
            ]
          };
        } catch (error) {
          return {
            content: [
              {
                type: 'text',
                text: `Erro ao listar conteúdo: ${error instanceof Error ? error.message : String(error)}`
              }
            ],
            isError: true
          };
        }
      }
    );

    // Tool para ler conteúdo de arquivo
    this.server.registerTool(
      'read_file_content',
      {
        title: 'Ler Conteúdo do Arquivo',
        description: 'Lê o conteúdo de um arquivo em um diretório compartilhado',
        inputSchema: {
          filePath: z.string().describe('Caminho completo do arquivo'),
          encoding: z.enum(['utf8', 'base64', 'hex']).default('utf8').describe('Codificação para leitura')
        }
      },
      async ({ filePath, encoding }: {
        filePath: string;
        encoding?: 'utf8' | 'base64' | 'hex';
      }): Promise<CallToolResult> => {
        try {
          const resolvedPath = resolve(filePath);
          
          // Verifica se o arquivo está em um diretório compartilhado
          const sharedDir = this.sharedDirectories.find(dir => 
            resolvedPath.startsWith(dir.path + '/') || resolvedPath === dir.path
          );
          
          if (!sharedDir) {
            throw new Error('Arquivo não está em um diretório compartilhado');
          }

          const fileStats = await stat(resolvedPath);
          if (!fileStats.isFile()) {
            throw new Error('Caminho especificado não é um arquivo');
          }

          const content = await fs.readFile(resolvedPath, (encoding || 'utf8') as BufferEncoding);
          const relativePath = relative(sharedDir.path, resolvedPath);

          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  filePath: resolvedPath,
                  relativePath,
                  sharedDirectory: sharedDir.name,
                  size: fileStats.size,
                  encoding,
                  content: content
                }, null, 2)
              }
            ]
          };
        } catch (error) {
          return {
            content: [
              {
                type: 'text',
                text: `Erro ao ler arquivo: ${error instanceof Error ? error.message : String(error)}`
              }
            ],
            isError: true
          };
        }
      }
    );

    // Tool para obter metadados de arquivo/diretório
    this.server.registerTool(
      'get_path_metadata',
      {
        title: 'Obter Metadados do Caminho',
        description: 'Obtém metadados de um arquivo ou diretório',
        inputSchema: {
          path: z.string().describe('Caminho do arquivo ou diretório')
        }
      },
      async ({ path }: { path: string }): Promise<CallToolResult> => {
        try {
          const resolvedPath = resolve(path);
          
          // Verifica se o caminho está em um diretório compartilhado
          const sharedDir = this.sharedDirectories.find(dir => 
            resolvedPath.startsWith(dir.path + '/') || resolvedPath === dir.path
          );
          
          if (!sharedDir) {
            throw new Error('Caminho não está em um diretório compartilhado');
          }

          const stats = await stat(resolvedPath);
          const relativePath = relative(sharedDir.path, resolvedPath);

          const metadata = {
            path: resolvedPath,
            relativePath,
            sharedDirectory: sharedDir.name,
            type: stats.isFile() ? 'file' : stats.isDirectory() ? 'directory' : 'other',
            size: stats.size,
            created: stats.birthtime,
            modified: stats.mtime,
            accessed: stats.atime,
            permissions: {
              readable: true, // Simplificado por ora
              writable: true,
              executable: stats.isFile() && (stats.mode & 0o111) !== 0
            }
          };

          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify(metadata, null, 2)
              }
            ]
          };
        } catch (error) {
          return {
            content: [
              {
                type: 'text',
                text: `Erro ao obter metadados: ${error instanceof Error ? error.message : String(error)}`
              }
            ],
            isError: true
          };
        }
      }
    );
  }

  /**
   * Configura os recursos (resources) do servidor MCP
   */
  private setupResources(): void {
    // Resource para listar diretórios compartilhados
    this.server.registerResource(
      'shared-directories-list',
      'mcp://directory-share/shared-directories',
      {
        title: 'Lista de Diretórios Compartilhados',
        description: 'Recurso contendo a lista de todos os diretórios compartilhados',
        mimeType: 'application/json'
      },
      async (): Promise<ReadResourceResult> => {
        return {
          contents: [
            {
              uri: 'mcp://directory-share/shared-directories',
              text: JSON.stringify(this.sharedDirectories, null, 2)
            }
          ]
        };
      }
    );
  }

  /**
   * Obtém o conteúdo de um diretório recursivamente
   */
  private async getDirectoryContents(
    dirPath: string, 
    recursive: boolean = false,
    showHidden: boolean = false,
    maxDepth?: number,
    excludePatterns?: string[],
    currentDepth: number = 0
  ): Promise<any[]> {
    const contents = [];
    
    try {
      const entries = await readdir(dirPath, { withFileTypes: true });
      
      for (const entry of entries) {
        // Pular arquivos ocultos se não habilitado
        if (!showHidden && entry.name.startsWith('.')) {
          continue;
        }

        // Aplicar padrões de exclusão se definidos
        if (excludePatterns && excludePatterns.some(pattern => 
          entry.name.includes(pattern) || entry.name.match(new RegExp(pattern))
        )) {
          continue;
        }

        const fullPath = join(dirPath, entry.name);
        const stats = await stat(fullPath);

        const item = {
          name: entry.name,
          path: fullPath,
          type: entry.isFile() ? 'file' : entry.isDirectory() ? 'directory' : 'other',
          size: stats.size,
          modified: stats.mtime,
          created: stats.birthtime
        };

        contents.push(item);

        // Se for recursivo e for um diretório, processar subdiretórios
        if (recursive && entry.isDirectory() && (maxDepth === undefined || currentDepth < maxDepth)) {
          try {
            const subContents = await this.getDirectoryContents(
              fullPath, 
              true, 
              showHidden, 
              maxDepth, 
              excludePatterns,
              currentDepth + 1
            );
            // Adicionar conteúdo do subdiretório com estrutura aninhada
            (item as any).contents = subContents;
          } catch (error) {
            // Se não conseguir acessar o subdiretório, continuar
            console.error(`Erro ao acessar ${fullPath}:`, error);
          }
        }
      }
    } catch (error) {
      throw new Error(`Erro ao ler diretório ${dirPath}: ${error instanceof Error ? error.message : String(error)}`);
    }

    return contents;
  }

  /**
   * Inicia o servidor MCP
   */
  async start(): Promise<void> {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.error('MCP Directory Share Server está rodando...');
  }
}

// Ponto de entrada principal
async function main(): Promise<void> {
  try {
    const server = new DirectoryShareServer();
    await server.start();
  } catch (error) {
    console.error('Erro fatal no servidor MCP:', error);
    process.exit(1);
  }
}

// Executa o servidor
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}