# Guia Completo: Configurando MCP Directory Share no VS Code

## 📋 Pré-requisitos

1. **Node.js** (versão 18 ou superior)
2. **VS Code** com extensão do **GitHub Copilot**
3. **Extensão MCP** para VS Code (se disponível)

## 🔧 Configuração Passo a Passo

### Passo 1: Preparar o Servidor MCP

```bash
# 1. Navegar até o diretório do projeto
cd /Users/gleidsonfersanp/workspace/AI/mcp-directory-share

# 2. Instalar dependências (se necessário)
npm install

# 3. Compilar o projeto
npm run build

# 4. Verificar se o build foi criado
ls -la build/
```

### Passo 2: Configurar no VS Code

#### Opção A: Configuração Automática (Projeto Local)

Se você está trabalhando dentro do projeto, a configuração já existe em `.vscode/mcp.json` :

```json
{
  "servers": {
    "mcp-directory-share": {
      "type": "stdio",
      "command": "node",
      "args": [
        "/Users/gleidsonfersanp/workspace/AI/mcp-directory-share/build/index.js"
      ]
    }
  }
}
```

#### Opção B: Configuração Manual (Workspace Específico)

1. **Criar arquivo de configuração:**

```bash
# Criar diretório .vscode no seu workspace
mkdir -p .vscode

# Criar arquivo de configuração MCP
touch .vscode/mcp.json
```

2. **Adicionar configuração:**

```json
{
  "servers": {
    "mcp-directory-share": {
      "type": "stdio",
      "command": "node",
      "args": [
        "/caminho/absoluto/para/mcp-directory-share/build/index.js"
      ]
    }
  }
}
```

#### Opção C: Configuração Global do VS Code

1. **Abrir configurações do VS Code:**
   * `Cmd+Shift+P` → "Preferences: Open User Settings (JSON)"

2. **Adicionar configuração MCP:**

```json
{
  "mcp.servers": {
    "mcp-directory-share": {
      "type": "stdio",
      "command": "node",
      "args": [
        "/caminho/absoluto/para/mcp-directory-share/build/index.js"
      ]
    }
  }
}
```

### Passo 3: Verificar a Configuração

1. **Reiniciar o VS Code**

2. **Testar o servidor:**

```bash
# Verificar se o servidor responde
echo '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{"roots":{"listChanged":true},"sampling":{}},"clientInfo":{"name":"test","version":"1.0.0"}}}' | node build/index.js
```

3. **Verificar logs (se disponível):**
   * `View` → `Output` → Selecionar "MCP" no dropdown

### Passo 4: Usar com GitHub Copilot

#### Adicionando Diretórios

O GitHub Copilot pode usar as ferramentas MCP automaticamente. Exemplo de conversa:

```
Usuário: "Adicione meu diretório de projetos ao contexto para o Copilot"

Copilot: Vou adicionar seu diretório de projetos. Qual é o caminho?

Usuário: "/Users/usuario/meus-projetos"

[O Copilot usará a ferramenta add_shared_directory automaticamente]
```

#### Explorando Código

```
Usuário: "Liste os arquivos Python no meu projeto atual"

[O Copilot usará list_directory_contents para mostrar arquivos .py]

Usuário: "Leia o conteúdo do arquivo main.py"

[O Copilot usará read_file_content para mostrar o arquivo]
```

## 🚀 Exemplo Prático Completo

### 1. Configuração Inicial

```bash
# Terminal 1: Preparar o servidor
cd /Users/gleidsonfersanp/workspace/AI/mcp-directory-share
npm run build

# Terminal 2: Testar configuração
echo '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' | node build/index.js
```

### 2. Configuração VS Code

Criar `.vscode/mcp.json` :

```json
{
  "servers": {
    "directory-share": {
      "type": "stdio",
      "command": "node",
      "args": [
        "/Users/gleidsonfersanp/workspace/AI/mcp-directory-share/build/index.js"
      ]
    }
  }
}
```

### 3. Interação com Copilot

```
Prompt: "Configure o diretório /Users/usuario/projetos para compartilhamento e liste seus conteúdos"

Copilot irá:
1. Usar add_shared_directory para adicionar o diretório
2. Usar list_directory_contents para mostrar arquivos
3. Fornecer contexto relevante baseado nos arquivos encontrados
```

## 🔍 Troubleshooting

### Problema: Servidor não inicia

```bash
# Verificar se Node.js está instalado
node --version

# Verificar se dependências estão instaladas
npm list

# Recompilar
npm run build
```

### Problema: VS Code não reconhece MCP

1. Verificar se a extensão MCP está instalada
2. Verificar sintaxe do JSON no arquivo de configuração
3. Reiniciar completamente o VS Code
4. Verificar logs de erro no Output panel

### Problema: Permissões de arquivo

```bash
# Dar permissões de execução
chmod +x build/index.js

# Verificar permissões de diretório
ls -la build/
```

## 📝 Comandos Úteis

```bash
# Compilar em modo watch
npm run dev

# Testar servidor isoladamente
node build/index.js < test-message.json

# Verificar se porta está em uso
lsof -i :3000  # se usando TCP transport

# Logs de debug
DEBUG=mcp:* node build/index.js
```

## 🎯 Próximos Passos

1. **Configurar diretórios padrão** que você usa frequentemente
2. **Criar aliases** para comandos comuns
3. **Documentar workflows** específicos do seu projeto
4. **Integrar com outros tools** do seu desenvolvimento

## 📚 Recursos Adicionais

* [Documentação MCP](https://modelcontextprotocol.io/)
* [GitHub Copilot Documentation](https://docs.github.com/copilot)
* [VS Code Extensions](https://marketplace.visualstudio.com/vscode)
