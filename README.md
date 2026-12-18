# Vintage Memories

Editor de fotos vintage em português do Brasil, planejado como uma PWA de página única com processamento local via Canvas.

## Estado do projeto

Os seis filtros estão aprovados para o MVP. A interface definitiva foi implementada com tema escuro, galeria de miniaturas da própria foto, comparação e exportação. A PWA está aprovada tecnicamente. Use o [Vintage Memories](https://jpuern.github.io/vintage-memories/) ou consulte o [repositório no GitHub](https://github.com/jpuern/vintage-memories). O [guia da PWA](docs/PWA.md) cobre a instalação e a publicação de novas versões.

## Executar localmente

Requer Node.js 22.12+ na linha 22, ou Node.js 24+, e npm. O ambiente usado na Foundation tem Windows, PowerShell, Node.js 22.13.0 e npm 11.10.1.

```sh
npm ci --ignore-scripts
npm run dev
```

Abra o endereço que o Vite informar, normalmente `http://localhost:5173`. Escolha uma foto JPEG, PNG ou WebP de até 64 MiB e 24 megapixels. No editor, use a galeria para escolher um filtro. Ajuste a intensidade ou pressione a foto para ver temporariamente o original. **Original** e **Editada** permitem a mesma comparação por botão. **Salvar foto** exporta nas dimensões orientadas originais, em JPEG a 95% ou PNG com transparência. O nome inclui filtro e intensidade. Use **Ampliar foto** para inspecionar detalhes. No celular, você também pode começar a pinça diretamente na foto do editor. No visualizador, faça pinça, toque duas vezes ou use os botões de zoom. Arraste a foto ampliada e compare **Original** e **Editada** no mesmo ponto. **Enquadrar** volta à foto inteira. A foto fica no dispositivo e apenas o último filtro oficial é memorizado.

Para verificar a indicação offline, execute `npm run build` e `npm run preview`. A tela inicial mostra **Disponível offline** depois que o build confirmar a preparação do cache.

Acrescente `?dev=1` ao endereço local para acessar baselines de filme, variantes históricas, candidatos e o **Calibration Lab**, com importação e exportação de configurações JSON.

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

Para repetir as medições de importação e prévia em desktop, configure o mesmo canal de navegador e execute `npm run bench:preview` com a porta local 5173 livre. O script gera as imagens sintéticas no dispositivo. Para comparar as versões a 12 MP, use `npm run bench:variations`. Para medir a prévia vintage, use `npm run bench:vintage` com a mesma configuração. Execute `npm run bench:export` para medir a exportação sintética e `npm run bench:hybrid` para comparar LUTs e conferir o orçamento gráfico.

O aplicativo tem zero dependências de produção. As dependências de desenvolvimento são Vite, TypeScript, tipos do Node.js, Biome e Playwright Test. [Registro de decisões e versões](docs/DECISIONS.md)

### Acesso ao registro npm

Na Foundation, o sandbox negou a resolução DNS e o npm mostrou `ENOTFOUND`. O teste com permissão de rede resolveu o domínio e recebeu `PONG` de `https://registry.npmjs.org/` com `strict-ssl=true`. A instalação usou essa mesma permissão. Em um ambiente gerenciado, teste `npm ping` e use o acesso autorizado pelo ambiente ou um cache verificado.

## Documentação

- [Regras permanentes para agentes](AGENTS.md)
- [Requisitos do produto](docs/PRD.md)
- [Arquitetura](docs/ARCHITECTURE.md)
- [Design e experiência](docs/DESIGN.md)
- [Motor e histórico dos filtros](docs/FILTERS.md)
- [Catálogo de seis filtros e parâmetros](docs/PRESET_CATALOG.md)
- [Recursos do Vintage Classic Hybrid](docs/HYBRID_ASSETS.md)
- [Inventário do pacote autoral e orçamento](docs/HYBRID_AUTHORED_V1.md)
- [Auditoria, candidato e laboratório de calibração](docs/HYBRID_CALIBRATION.md)
- [Acabamento do Final Candidate](docs/VINTAGE_FINAL_CANDIDATE.md)
- [Comparação experimental do Vintage Classic](docs/VINTAGE_EVALUATION.md)
- [Fases de desenvolvimento](docs/ROADMAP.md)
- [Plano de testes e resultados por fase](docs/TEST_PLAN.md)
- [Backlog e critérios de aceitação](docs/TASKS.md)
- [Registro de decisões e riscos](docs/DECISIONS.md)

## Instalação PWA

O build foi preparado para instalação standalone e uso offline. Use o [guia de instalação, publicação e teste no Galaxy S23](docs/PWA.md).
