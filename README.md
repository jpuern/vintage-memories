# Vintage Memories

Editor de fotos vintage em português do Brasil. Abra uma foto, escolha um dos seis filtros e salve em JPEG ou PNG. A edição acontece no dispositivo e o app funciona offline depois da preparação inicial.

[**Abrir o aplicativo**](https://jpuern.github.io/vintage-memories/) · [Notas da versão 1.0.0](CHANGELOG.md) · [Guia da PWA](docs/PWA.md)

![Editor desktop com uma paisagem sintética e os seis filtros](docs/screenshots/editor-desktop.jpg)

[Captura do editor em celular emulado](docs/screenshots/editor-mobile.jpg). As capturas usam uma paisagem sintética desenhada localmente para a documentação.

## O que você pode fazer

- Importar JPEG, PNG e WebP estáticos de até 64 MiB e 24 megapixels.
- Escolher Vintage Classic, Kodak 1970, Polaroid, Retro 1990, Classic Black & White ou Cinematic Vintage e ajustar a intensidade.
- Comparar original e editada. Use **Ampliar foto** ou comece uma pinça na foto para inspecionar detalhes sem alterar o arquivo exportado.
- Salvar JPEG a 95% ou PNG com transparência nas dimensões orientadas originais. O compartilhamento nativo aparece em navegadores compatíveis.

## Instalar e usar offline

1. Abra o [Vintage Memories](https://jpuern.github.io/vintage-memories/) com internet e aguarde **Disponível offline**.
2. No Android ou desktop, use **Instalar aplicativo** quando disponível ou a opção de instalação no menu do navegador. No Safari do iPhone ou iPad, use **Compartilhar → Adicionar à Tela de Início**.
3. Abra pelo ícone **Vintage**. Se uma atualização estiver pronta, salve a edição, feche todas as janelas e abas do app e abra novamente.

A avaliação inicial do responsável no Galaxy S23 foi satisfatória. A matriz de outros aparelhos físicos, leitores de tela nativos e desempenho móvel ainda tem lacunas. [Instalação, compatibilidade e recuperação](docs/PWA.md)

## Arquitetura

TypeScript e Vite empacotam um aplicativo estático com Canvas 2D, processamento em Workers e cache offline por Service Worker. Fotografias, miniaturas e resultados permanecem na sessão local. Somente o último filtro oficial é memorizado. O build usa recursos empacotados, sem backend, analytics ou dependências de produção do aplicativo. [Arquitetura detalhada](docs/ARCHITECTURE.md) · [Catálogo dos filtros](docs/PRESET_CATALOG.md)

## Desenvolvimento e testes

Use Node.js 22.12+ na linha 22 ou Node.js 24+. O CI usa Node.js 24.

```sh
npm ci --ignore-scripts
npm run dev
npm run lint
npm run typecheck
npm run test:unit
npx playwright install chromium
npm run test:e2e
npm run build
npm run preview
```

`npm test` roda unitários e E2E. Para usar o Chrome instalado no PowerShell, defina `$env:PLAYWRIGHT_CHANNEL = 'chrome'`. Use `npm run format` para formatar arquivos e `npm run bench:preview` ou `npm run bench:export` para medir imagens sintéticas.

Acrescente `?dev=1` para usar o Calibration Lab, variantes históricas e importação ou exportação de calibrações JSON. O GitHub Actions valida antes de publicar na `main`. [Plano de testes](docs/TEST_PLAN.md) · [Roadmap](docs/ROADMAP.md) · [Backlog](docs/TASKS.md)

## Licenças e procedência

O repositório público não declara uma licença de código aberto para o Vintage Memories. Os cinco recursos gráficos derivados têm autorização de uso e redistribuição neste repositório e no aplicativo publicado. O aviso de licença do runtime distribuído pelo Vite acompanha o build em `third-party-notices.txt`. [Licenciamento no GitHub](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository) · [Inventário dos recursos autorais](docs/HYBRID_AUTHORED_V1.md)
