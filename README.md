# Vintage Memories

Editor de fotos vintage em português do Brasil, planejado como uma PWA de página única com processamento local via Canvas.

## Estado do projeto

A VM-03 entrega o motor modular e a prévia automática do **Vintage Classic**. O filtro aguarda avaliação visual. Exportação, outros presets e PWA permanecem nas próximas tarefas.

## Executar localmente

Requer Node.js 22.12+ na linha 22, ou Node.js 24+, e npm. O ambiente usado na Foundation tem Windows, PowerShell, Node.js 22.13.0 e npm 11.10.1.

```sh
npm ci --ignore-scripts
npm run dev
```

Abra o endereço que o Vite informar, normalmente `http://localhost:5173`. Escolha uma foto de até 64 MiB e 24 megapixels. A prévia tem lado maior de até 1280 px. O arquivo fica em memória durante a edição. A prévia começa em 85%. Compare pelos botões **Original** e **Vintage Classic**, use o controle de 0 a 100% e selecione **Restaurar padrão** para voltar a 85%.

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

Para repetir as medições de importação e prévia em desktop, configure o mesmo canal de navegador e execute `npm run bench:preview` com a porta local 5173 livre. O script gera as imagens sintéticas no dispositivo. Para medir a prévia vintage, use `npm run bench:vintage` com a mesma configuração.

O aplicativo tem zero dependências de produção. As dependências de desenvolvimento são Vite, TypeScript, tipos do Node.js, Biome e Playwright Test. [Registro de decisões e versões](docs/DECISIONS.md)

### Acesso ao registro npm

Na Foundation, o sandbox negou a resolução DNS e o npm mostrou `ENOTFOUND`. O teste com permissão de rede resolveu o domínio e recebeu `PONG` de `https://registry.npmjs.org/` com `strict-ssl=true`. A instalação usou essa mesma permissão. Em um ambiente gerenciado, teste `npm ping` e use o acesso autorizado pelo ambiente ou um cache verificado.

## Documentação

- [Regras permanentes para agentes](AGENTS.md)
- [Requisitos do produto](docs/PRD.md)
- [Arquitetura](docs/ARCHITECTURE.md)
- [Design e experiência](docs/DESIGN.md)
- [Motor e catálogo de filtros](docs/FILTERS.md)
- [Fases de desenvolvimento](docs/ROADMAP.md)
- [Plano de testes e resultados por fase](docs/TEST_PLAN.md)
- [Backlog e critérios de aceitação](docs/TASKS.md)
- [Registro de decisões e riscos](docs/DECISIONS.md)
