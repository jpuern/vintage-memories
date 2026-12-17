# Plano de testes

## Estratégia e ferramentas

| Nível | Ferramenta proposta | Casos principais |
| --- | --- | --- |
| Unidade | `node:test` para funções puras TypeScript, com `--experimental-strip-types` no Node 22.13 e checagem separada via `tsc`. | Curvas, saturação, intensidade 0/100, sementes, alfa, IDs e fallback de preferência, dimensões e assinaturas de arquivos. |
| Integração | Playwright em navegador real, com página de teste exercitando módulos do build. | Decodificação, EXIF, Canvas, modo Worker e fallback, MIME e proporções na saída, preferências indisponíveis e falhas do encoder. |
| End-to-end | Playwright no build local de produção. | Importar → aplicar padrão → trocar estilo → ajustar → comparar → salvar. Reabrir, exportar offline e atualizar o shell com uma edição aberta. |
| Responsividade e acessibilidade | Playwright com viewport e toque emulados, teclado e verificação manual. | 320 CSS px, tablet, desktop, retrato/paisagem, zoom, foco e texto ampliado. |
| Mobile e PWA | Aparelhos físicos Android e iOS como parte da validação de saída. | Seletor de fotos, memória, instalação, modo standalone, reabertura offline e destino real de salvamento. |
| Desempenho | `performance.mark()` em cenário de teste e coleta pelo navegador. | Tempo até a prévia, tempo de exportação e responsividade durante importação, ajustes rápidos e exportação. |

Começar com Chromium desktop, adicionar Firefox e WebKit para o fluxo básico conforme os binários estiverem disponíveis. Usar Chrome Android e Safari iOS físicos para confirmar instalação, seletor e salvamento. Emulação reduz o custo de regressão e complementa a cobertura dos fluxos nativos. [Emulação no Playwright](https://playwright.dev/docs/emulation)

## Matriz de entrada e saída

- **Formatos:** JPEG com EXIF normal, rotacionado e espelhado. PNG com transparência. WebP estático. Exercitar quadrada, vertical, horizontal e panorâmica.
- **Erros:** arquivo vazio, extensão enganosa, formato fora do suporte inicial, animação, arquivo truncado, dimensões inválidas, excesso de bytes ou pixels, falha de decodificação ou codificação. Em todos os casos, conferir mensagem em pt-BR e recuperação.
- **Dimensões:** fotos de 1 × 1 px, fotos de 12 MP em ambas as orientações, amostra de 24 MP e amostra de 48 MP que deve ser rejeitada pelo limite previsto. Ler as dimensões do arquivo efetivamente produzido e comparar com as dimensões orientadas. Testar enquadramento, alfa e Polaroid.
- **Processamento:** amostras sintéticas para verificar luminância, limites dos canais, neutralidade a 0, repetibilidade, densidade de grão e continuidade entre faixas. Conferir amostras em coordenadas normalizadas correspondentes entre escalas. Usar fotos autorizadas de pele, retrato e paisagem para revisão visual. Usar tolerância em comparações entre navegadores e decodificadores.
- **Concorrência e memória:** ajustes rápidos, troca de foto durante processamento, exportação com snapshot e novas tentativas após falha. Verificar ausência de resultado obsoleto e liberação de recursos após sessões repetidas.
- **Offline e privacidade:** aguardar confirmação de cache, fechar a aba, reabrir offline e iniciar uma edição nova até a exportação. Inspecionar tráfego e armazenamento antes e depois. Em exportações, conferir que marcadores GPS e demais metadados sensíveis das fixtures foram descartados. Exercitar primeiro acesso online, atualização com cache prévio e uso com armazenamento bloqueado.

## Metas iniciais de desempenho

Em um Android intermediário e no iPhone de referência escolhidos antes da Fase 4, usar uma foto JPEG de 12 MP, prévia de até 1280 px e o Vintage Classic. Em dez repetições por dispositivo, registrar mediana e máximo, com metas iniciais de mediana de até 2 s da escolha do arquivo à primeira prévia, até 300 ms do fim de um ajuste à nova prévia e até 8 s para codificar a exportação. Incluir nessas medições o tempo de fila quando aplicável. Conferir que navegação e controles continuam respondendo durante a exportação. Registrar aparelho, navegador, arquivo e versão do build. Se as metas falharem, comparar Worker e fallback, identificar o estágio dominante e ajustar com base nas medições.

Essas metas são propostas para validação em dispositivo físico e ficam para a fase de robustez. Registrar as verificações de cada fase com comando, resultado, ambiente e cobertura pendente.

[Execução de TypeScript no Node 22.13](https://nodejs.org/download/release/v22.13.0/docs/api/typescript.html)

## Resultados da Foundation

Ambiente: Windows, Node.js 22.13.0, npm 11.10.1 e Chrome 159.0.8154.60, usando o canal instalado do Playwright.

| Verificação | Resultado |
| --- | --- |
| `npm ci --ignore-scripts --offline --no-audit` | Instalação limpa a partir do lockfile e cache verificado. |
| `npm run lint` | 14 arquivos checados. Nenhum diagnóstico. |
| `npm run typecheck` | Concluído com código 0. |
| `npm test` com `PLAYWRIGHT_CHANNEL=chrome` | 5 testes de unidade e 4 E2E passaram. Inclui teclado, arquivo vazio, troca e remoção, tráfego na mesma origem sem upload, ausência de persistência da seleção e layout a 320 CSS px. |
| `npm run build` | Build de produção concluído. |
| Servidor Vite de desenvolvimento | HTTP 200 em `127.0.0.1:5173`, com renderização no Chrome em 1120 e 320 CSS px. |

O sandbox impediu o encerramento automático do primeiro servidor de E2E no Windows. O processo de teste identificado foi encerrado, a instalação limpa foi repetida e a execução final de `npm test` completou sob permissão do ambiente. A suíte unitária emite o aviso esperado do recurso experimental de TypeScript do Node 22.13. A cobertura desta fase não inclui decodificação, exportação, offline, Safari, Firefox ou aparelhos móveis físicos.
