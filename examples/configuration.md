# Exemplo de configuração para diferentes clientes MCP

## VS Code com GitHub Copilot

Arquivo: `.vscode/mcp.json` (no seu workspace)

```json
{
  "servers": {
    "mcp-directory-share": {
      "type": "stdio",
      "command": "node",
      "args": ["/caminho/absoluto/para/mcp-directory-share/build/index.js"]
    }
  }
}
```

## Claude Desktop

Arquivo: `~/Library/Application Support/Claude/claude_desktop_config.json` (macOS)
Arquivo: `%APPDATA%\Claude\claude_desktop_config.json` (Windows)

```json
{
  "mcpServers": {
    "directory-share": {
      "command": "node",
      "args": ["/caminho/absoluto/para/mcp-directory-share/build/index.js"]
    }
  }
}
```

## Exemplo de Fluxo de Uso

1. **Configurar Diretórios Compartilhados**

```
Agente: Por favor, adicione meu diretório de projetos ao contexto.
Usuário: Use a ferramenta add_shared_directory com:
- path: /Users/usuario/projetos
- name: Projetos de Desenvolvimento
- includeHidden: false
- maxDepth: 3
```

2. **Explorar Estrutura**

```
Agente: Pode me mostrar a estrutura do diretório de projetos?
Ferramenta: list_directory_contents com recursive: true
```

3. **Ler Arquivos**

```
Agente: Preciso ver o conteúdo do arquivo README.md
Ferramenta: read_file_content com o caminho do arquivo
```

4. **Obter Informações**

```
Agente: Quais são os metadados deste arquivo?
Ferramenta: get_path_metadata
```
