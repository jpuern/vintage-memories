# Vintage Memories

Editor de fotos vintage em português do Brasil, planejado como uma PWA de página única com processamento local via Canvas.

## Estado do projeto

A fase Foundation entrega a estrutura TypeScript/Vite, uma tela responsiva de seleção local e utilitários de geometria e amostragem procedural. A tela permite escolher, trocar e remover o arquivo selecionado. A decodificação, a aplicação de filtros, a exportação e a PWA pertencem às fases seguintes. A Fase 2 aguarda aprovação.

## Executar localmente

Requer Node.js 22.12+ na linha 22, ou Node.js 24+, e npm. O ambiente usado na Foundation tem Windows, PowerShell, Node.js 22.13.0 e npm 11.10.1.

```sh
npm ci --ignore-scripts
npm run dev
```

Abra o endereço que o Vite informar, normalmente `http://localhost:5173`.

## Validação

```sh
npm run lint
npm run typecheck
npm run test:unit
npx playwright install chromium
npm run test:e2e
npm run build
npm run preview
```

`npm test` executa a suíte completa. O E2E gera seu próprio build e inicia o servidor em loopback na porta 4173. Se o Chromium do Playwright estiver indisponível, use uma instalação local do Google Chrome ou Microsoft Edge. Exemplo para PowerShell:

```powershell
$env:PLAYWRIGHT_CHANNEL = 'chrome'
npm test
Remove-Item Env:PLAYWRIGHT_CHANNEL
```

`npm run format` formata os arquivos de código e configuração. O lockfile é gerado pelo npm.

O aplicativo tem zero dependências de produção. As dependências de desenvolvimento são Vite, TypeScript, tipos do Node.js, Biome e Playwright Test. [Registro de decisões e versões](docs/DECISIONS.md)

### Acesso ao registro npm

Nesta sessão, o sandbox negou a resolução DNS e o npm mostrou `ENOTFOUND`. O teste com permissão de rede resolveu o domínio e recebeu `PONG` de `https://registry.npmjs.org/` com `strict-ssl=true`. A instalação usou essa mesma permissão. Em um ambiente gerenciado, teste `npm ping` e use o acesso autorizado pelo ambiente ou um cache verificado.

## Documentação

- [Regras permanentes para agentes](AGENTS.md)
- [Requisitos do produto](docs/PRD.md)
- [Arquitetura](docs/ARCHITECTURE.md)
- [Design e experiência](docs/DESIGN.md)
- [Motor e catálogo de filtros](docs/FILTERS.md)
- [Fases de desenvolvimento](docs/ROADMAP.md)
- [Plano de testes e resultados da Foundation](docs/TEST_PLAN.md)
- [Backlog e critérios de aceitação](docs/TASKS.md)
- [Registro de decisões e riscos](docs/DECISIONS.md)
