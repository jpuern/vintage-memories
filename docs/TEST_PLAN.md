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

## Resultados da VM-02

| Verificação | Resultado |
| --- | --- |
| `npm run lint` | 25 arquivos checados, sem diagnósticos. |
| `npm run typecheck` | Código de saída 0. |
| `npm test` com `PLAYWRIGHT_CHANNEL=chrome` | 14 unitários e 12 E2E passaram no Chrome 159.0.8154.60. |
| `npm run test:e2e` com `PLAYWRIGHT_CHANNEL=msedge` | Os 12 E2E passaram no Edge local. |
| `npm run build` | Build de produção concluído nas duas execuções E2E. |

A suíte cobre JPEG progressivo, PNG com alfa, WebP VP8/VP8L, assinatura em desacordo com extensão e MIME, corrupção, truncamento, conteúdo desconhecido, animação, falha do decoder, limites, proporções, EXIF de 1 a 8 e EXIF em PNG e WebP. Os testes de navegador também verificam os quadrantes da prévia, a serialização da troca rápida, a remoção durante decodificação, a liberação de bitmap e URL local, a ausência de tráfego de upload e o layout a 320 CSS px. As fixtures em `tests/fixtures/` são sintéticas. O gerador opcional usa Python com Pillow 12.0.0. Os testes usam os arquivos versionados e dispensam Python, Pillow e acesso externo.

### Medições de importação e prévia

`npm run bench:preview` com `PLAYWRIGHT_CHANNEL=chrome`, em Windows desktop, Intel Core i7-8750H com 12 CPUs lógicas e 16 GiB de RAM, Node.js 22.13.0, Chrome headless 159.0.8154.60 e servidor local de desenvolvimento. O script gera JPEG e PNG sintéticos, descarta uma execução de aquecimento e mede cinco repetições por formato e tamanho. Os tempos excluem a geração das fixtures e a abertura do seletor. A etapa de Canvas inclui uma leitura de um pixel para confirmar a rasterização. O total tem sua própria mediana e, portanto, pode diferir da soma das medianas por etapa.

| Imagem | Formato | Arquivo (KiB) | Validação (ms) | Decodificação e redução (ms) | Canvas (ms) | Total mediano (ms) | Total máximo (ms) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 2 MP, 2000 × 1000 | JPEG | 274 | 3,1 | 41,9 | 3,9 | 49,0 | 96,4 |
| 2 MP, 2000 × 1000 | PNG | 1790 | 32,5 | 66,2 | 3,3 | 105,3 | 108,3 |
| 8 MP, 4000 × 2000 | JPEG | 530 | 3,7 | 60,9 | 3,6 | 68,3 | 78,8 |
| 8 MP, 4000 × 2000 | PNG | 6397 | 144,3 | 226,9 | 4,1 | 381,2 | 403,3 |
| 12 MP, 4000 × 3000 | JPEG | 615 | 3,7 | 79,6 | 4,3 | 87,3 | 89,7 |
| 12 MP, 4000 × 3000 | PNG | 9142 | 193,2 | 270,6 | 5,8 | 479,3 | 524,3 |
| 24 MP, 6000 × 4000 | JPEG | 721 | 7,7 | 370,0 | 6,5 | 384,5 | 742,1 |
| 24 MP, 6000 × 4000 | PNG | 16968 | 298,3 | 441,9 | 4,3 | 770,0 | 837,9 |

Essas medições descrevem as fixtures e o desktop testado. A capacidade real do decoder, o custo de PNG com CRC e a memória para imagens grandes continuam sujeitos à validação em Android e iOS físicos. Firefox e Safari também permanecem na matriz futura.


## Resultados da VM-03

| Verificação | Resultado |
| --- | --- |
| `npm run lint` | 42 arquivos checados, sem diagnósticos. |
| `npm run typecheck` | Código de saída 0. |
| `npm run test:unit` | 30 testes passaram, incluindo controles de cor isolados, efeitos individuais, ordem, intensidades, seed, faixas, extremos tonais e alfa. |
| `npm run test:e2e` | 15 testes passaram no Chrome e 15 no Edge. Cobertura inclui comparação, restauração do padrão, fila, remoção, fallback sem Worker, privacidade e tela de 320 CSS px. |
| `npm run build` | Build de produção passou em ambas as execuções E2E, incluindo o módulo Worker. |
| Conferência local com o original fornecido | A foto abriu no Chrome e os modos original e vintage mantiveram os mesmos 960 × 1280 px de prévia. Nenhum arquivo pessoal ou derivado foi gravado. |

### Benchmark no desktop

`PLAYWRIGHT_CHANNEL=chrome` com `npm run bench:vintage`, no mesmo Windows desktop da VM-02, Intel Core i7-8750H, 16 GiB de RAM, Chrome headless 159.0.8154.60 e Node.js 22.13.0. Foram usados os mesmos JPEGs sintéticos da VM-02, com cinco amostras por tamanho após aquecimento. O tempo de preset é o intervalo entre o pedido ao Worker e o retorno dos pixels; inclui a transferência. O total vai do evento local de importação à primeira prévia vintage disponível no Canvas, sem tempo do seletor. Ajustes e rajadas são observados por quadro de animação.

| Fonte | VM-02 original mediano (ms) | VM-03 preset mediano (ms) | VM-03 importação mediana / máxima (ms) | Ajuste mediano (ms) | Último ajuste em rajada (ms) | Maior intervalo de quadro na rajada (ms) |
| --- | --- | --- | --- | --- | --- | --- |
| 2 MP | 49,0 | 465,1 | 549,2 / 749,7 | 33,5 | 33,2 | 18,6 |
| 8 MP | 68,3 | 376,9 | 466,3 / 566,1 | 33,4 | 33,3 | 17,1 |
| 12 MP | 87,3 | 502,9 | 633,3 / 666,4 | 33,3 | 33,3 | 17,2 |
| 24 MP | 384,5 | 374,0 | 516,0 / 566,4 | 33,5 | 33,3 | 19,5 |

Vinte eventos em quatro quadros enviaram três pedidos ao Worker em cada amostra. A prévia processa apenas o quadro reduzido, de até 1280 px no lado maior. Por isso, o custo do preset depende da proporção da foto e do agendamento do navegador, além da resolução de origem. As colunas da VM-02 e da VM-03 vêm de sessões distintas e ilustram a diferença entre disponibilizar a foto original e disponibilizar a primeira versão vintage. A repetição de `npm run bench:preview` nesta entrega apresentou medianas JPEG de 55,6, 64,7, 81,7 e 131,7 ms. A diferença no caso de 24 MP reforça a variação entre sessões. A avaliação de desempenho em Android e iOS físicos, a matriz Firefox/Safari e a comparação com a futura exportação em resolução integral permanecem pendentes. A validação técnica não constitui aprovação estética.

## Resultados da VM-04

| Verificação | Resultado |
| --- | --- |
| `npm run lint` e `npm run typecheck` | Passaram. O Biome checou 52 arquivos sem diagnósticos. |
| `npm run test:unit` | 32 testes passaram. |
| `npm run test:e2e` | 21 testes passaram no Chrome e 21 no Edge. |
| `npm run build` | Passou nas duas execuções E2E e gerou os Workers da prévia e da exportação. |

Os testes leram os bytes dos arquivos efetivamente baixados. Cobriram JPEG e PNG, nomes, dimensões, EXIF 6, ausência de GPS, transparência em PNG e fundo branco em JPEG, intensidades 0%, 45% e 100%, clique duplo, snapshot, cancelamento por troca e remoção, erro de codificação e nova tentativa sem Worker. Na comparação PNG, a diferença RGB média ficou abaixo de 3 níveis de 8 bits depois de redimensionar o exportado para a prévia. Uma faixa sintética de pixels alternados confirmou que o arquivo de 1800 × 1200 foi processado a partir da fonte, cuja prévia tinha 1280 px no lado maior. A fixture GPS é totalmente sintética e usa coordenadas de teste 0°, 0°.

### Benchmark de exportação

`PLAYWRIGHT_CHANNEL=chrome` e `npm run bench:export`, em Windows desktop, Intel Core i7-8750H, 16 GiB de RAM, Chrome headless 159.0.8154.60 e Node.js 22.13.0. Cada cenário usa duas exportações de um JPEG sintético com intensidade de 85%. O processamento vai do início do efeito ao início da codificação. O total inclui inicialização do Worker, decodificação, composição, efeito e codificação até o recebimento do Blob. Exclui o seletor de arquivos, a importação original e o tempo de gravação do navegador. A memória é o maior aumento amostrado da soma do working set dos processos Chromium identificados no início da exportação, em relação à primeira amostra da rodada. A medição é por processo e inclui alocações do navegador além do Canvas.

| Fonte | Formato | Processamento (ms) | Total (ms) | Saída (KiB) | Pico adicional (MiB) |
| --- | --- | ---: | ---: | ---: | ---: |
| 2 MP | JPEG | 982 | 1070 | 535 | 28,0 |
| 2 MP | PNG | 778 | 903 | 3389 | 21,5 |
| 8 MP | JPEG | 3481 | 3632 | 1511 | 77,9 |
| 8 MP | PNG | 3647 | 3964 | 8436 | 71,5 |
| 12 MP | JPEG | 4708 | 4909 | 2158 | 93,8 |
| 12 MP | PNG | 4440 | 4817 | 11372 | 93,8 |
| 24 MP | JPEG | 8987 | 9348 | 3610 | 178,8 |
| 24 MP | PNG | 8630 | 9141 | 15594 | 145,5 |

Os tempos são medianas das duas medições por cenário. Os tamanhos são das primeiras saídas geradas por cenário. O pico de memória é o maior das duas amostragens. O teto de alocação, a estabilidade e o destino de download em Android e iOS reais permanecem na matriz da VM-08. As diferenças inevitáveis no detalhe fino entre prévia e exportação estão registradas em [FILTERS.md](FILTERS.md).

## Refinamento experimental do Vintage Classic

Lint, typecheck e build passaram. A suíte final teve 37 testes unitários e 22 E2E. Os 22 E2E passaram tanto no Chrome quanto no Edge.

O teste E2E alterna as quatro opções na mesma foto e a 67%, confere a intensidade em cada versão, compara o PNG exportado da variante selecionada com os pixels da prévia e verifica troca rápida e 0%. Os testes unitários verificam contraste e gradação, textura e desgaste isolados, bordas com trechos intactos e cantos assimétricos, determinismo, alfa e renderização por faixas. A comparação sintética inspecionada usa uma natureza-morta criada em Canvas, com amostras cromáticas e dois recortes de canto por versão, a 85%.

O benchmark `npm run bench:variations` processou o mesmo JPEG sintético de 12 MP duas vezes por versão, com exportação JPEG a 85% e ajuste subsequente de prévia de 85% a 52%. Windows, Intel Core i7-8750H, 16 GiB, Chrome headless 159.0.8154.60 e Node 22.13.0. A prévia inclui importação. A exportação total inclui decodificação, processamento e codificação até receber o Blob.

| Versão | Importação até prévia (ms) | Ajuste (ms) | Efeito na exportação (ms) | Exportação total (ms) |
| --- | ---: | ---: | ---: | ---: |
| Vintage Classic v1 | 742 | 33 | 4429 | 4638 |
| Soft Vintage | 557 | 34 | 4770 | 4958 |
| Classic Amber | 543 | 36 | 4450 | 4642 |
| Antique Print | 547 | 42 | 4478 | 4675 |

Na amostra, Soft Vintage acrescentou 320 ms ao total de exportação em relação ao v1. Classic Amber e Antique Print ficaram dentro de 37 ms do v1. São médias de duas repetições em desktop. A validação visual com as fotografias exportadas e o desempenho móvel continuam pendentes.

## Infraestrutura do Vintage Classic Hybrid

Lint, typecheck e build passaram. Os 24 testes E2E passaram no Chrome e no Edge. Os 43 testes unitários passaram, incluindo dimensões, canais e orçamento dos arquivos distribuídos.

O laboratório permite comparar a imagem original e quatro estágios. O E2E confirma diferenças entre os estágios, igualdade entre a prévia e o PNG exportado na mesma resolução e reabertura, importação e exportação híbridas sem rede após o primeiro cache. Testes unitários cobrem validação binária e ordem dos eixos da LUT, interpolação em cubos não lineares, modos de mesclagem, cobertura de máscaras, amostragem física nos dois eixos, determinismo por faixas, alfa e intensidade zero.

Benchmark com `npm run bench:hybrid`. A parte de LUT mediu a mediana de sete repetições de 400 mil pixels após uma passagem de aquecimento, no Node 22.13.0 em Windows desktop com Intel Core i7-8750H e 16 GiB. O erro é a distância absoluta à transformação autoral, em códigos RGB de 8 bits, numa grade independente de 52³ entradas. O peso refere-se ao binário e à sua tabela RGB16 decodificada. Isso mede a interpolação em isolamento. Tempos completos de processamento e extração de texturas não estão nessa tabela.

| Cubo | Interpolação | RGB16 (KiB) | Mediana (ms) | Erro médio | Erro máximo |
| --- | --- | ---: | ---: | ---: | ---: |
| 17³ | Trilinear | 28,79 | 26,13 | 0,103 | 2,149 |
| 17³ | Tetraédrica | 28,79 | 27,52 | 0,092 | 2,295 |
| 33³ | Trilinear | 210,57 | 48,92 | 0,028 | 1,150 |
| 33³ | Tetraédrica | 210,57 | 38,24 | 0,024 | 1,197 |

Na inspeção da prancha sintética, as amostras de tons escuros, pele, creme e rosa arredondaram para os mesmos valores nos quatro casos. Verde-água variou um nível por canal entre 17³ trilinear e as outras opções. Na grade mais ampla, 33³ tetraédrica teve o menor erro médio e foi mais rápida do que 33³ trilinear nesta execução. 33³ trilinear apresentou o menor erro máximo. A configuração inicial do laboratório usa 33³ tetraédrica; 17³ permanece uma opção de menor peso para avaliar com as máscaras definitivas.

No Chrome 159, o pacote completo com os dois cubos ocupou **885.145 bytes (0,84 MiB)**. A composição completa carregou **855.667 bytes comprimidos** e reteve **2.334.619 bytes (2,23 MiB)** em LUT, planos escalares e níveis reduzidos. Mudar para o estágio papel reutilizou esse conjunto, e o descarte reduziu a contagem a zero. Dois contextos equivalentes simultâneos somariam cerca de **4,45 MiB** nessas estruturas. A contagem de buffers não mede bitmap, canvas, decodificação temporária ou memória total do navegador. Os recursos definitivos terão nova medição.

A preparação autoral foi exercitada a partir de fixtures locais. Produziu um atlas de cantos de 1024 × 1024 RGBA e 47.944 bytes e um WebP opaco de papel de 2048 × 2048 e 1.579.662 bytes. Esses derivados serviram para verificar o utilitário e ficaram fora do pacote. O funcionamento e o orçamento devem ser reavaliados em celulares reais e com os materiais definitivos.

## Validação dos recursos autorais Hybrid v1

- A preparação reproduziu o mesmo SHA-256 para os cinco arquivos. Foram verificados dimensão, formato, RGB branco nas máscaras, alfa parcial, ocupação por faixa e célula, sobreposição da luz e sombra dos vincos, partículas esparsas, neutralidade do papel e igualdade dos pixels em bordas opostas.
- A suíte E2E compara os dois grupos nos estágios LUT, LUT + grão, LUT + papel e composição completa. Verifica 0%, 85% e 100%, retrato, paisagem, quadrado, troca de pacote, alfa, PNG e reabertura do build seguida de exportação sem rede.
- Uma comparação adicional no Chrome 159 usou a mesma matriz sintética de 1800 × 1200 px e a mesma seed a 85%. O PNG integral redimensionado para a prévia de 900 × 600 px apresentou diferença absoluta média de 1,14 por canal RGB na escala de 0 a 255. O teste E2E registra igualdade dos pixels quando a prévia e a exportação têm o mesmo tamanho. A reamostragem afeta principalmente grão, fibras e partículas.
- A validação de memórias e os limites de distribuição constam no [inventário autoral](HYBRID_AUTHORED_V1.md). Ainda falta avaliar fotos autorizadas em resolução integral e medir em aparelhos móveis físicos.

A suíte final no Chrome 159 para Windows aprovou 44 testes unitários e 26 E2E. Também passaram lint, typecheck e build de produção com geração do service worker. O seletor foi validado a 320 CSS px.

### Benchmark de exportação

Windows desktop, Intel Core i7-8750H, 16 GiB, Chrome 159.0.8154.60 e Node 22.13.0. Imagens sintéticas de 4000 × 3000 e 6000 × 4000, composição completa a 85% e JPEG a 95%. Duas exportações por cenário. Os tempos são medianas. A coluna RSS registra o maior aumento amostrado na soma dos processos observados do navegador durante a exportação, com possíveis variações por escalonamento, coleta e alocações de Canvas. Os números não representam aparelhos móveis.

| Pacote | Entrada | Processamento (ms) | Total (ms) | Saída (KiB) | Aumento de RSS (MiB) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Sintético | 12 MP | 5.092 | 5.413 | 2.259 | 92,4 |
| Autoral | 12 MP | 7.592 | 8.158 | 2.218 | 111,6 |
| Sintético | 24 MP | 10.959 | 11.416 | 3.734 | 189,2 |
| Autoral | 24 MP | 11.757 | 12.341 | 3.670 | 194,9 |

```powershell
$env:PLAYWRIGHT_CHANNEL = 'chrome'
$env:BENCH_HYBRID = 'synthetic'
npm run bench:export
$env:BENCH_HYBRID = 'authored'
npm run bench:export
npm run bench:hybrid
```

## Calibração e nomes de exportação

Foram executados lint, typecheck, build, 49 testes unitários e 27 E2E em Chrome 159 no Windows. A cobertura inclui rampas e cores do novo cubo, controles e extremos, configuração JSON canônica e inválida, restauração, nomes de todas as variantes e estágios nos dois formatos, e alteração de preset, intensidade e formato com a exportação em andamento. A exportação PNG do laboratório coincide com a prévia de mesmo tamanho, incluindo alfa. O candidato foi processado e exportado durante reabertura offline. A inspeção adicional do laboratório a 320 CSS px confirmou 16 controles, nove alternâncias, prévia fixa durante a rolagem e ausência de rolagem horizontal. As medições sintéticas e limitações estão no [registro de calibração](HYBRID_CALIBRATION.md).

## Refinamento final experimental do Vintage Classic

Lint, typecheck, build, 51 testes unitários e 28 E2E passaram em Chrome no Windows. A rodada final usou três workers de Playwright. A cobertura verifica a continuidade e o determinismo da margem, os nomes, a seleção a 100%, a exportação offline e a reprodução da configuração final pelo JSON v2 com a prévia do laboratório. A suíte também mantém a cobertura dos JSON v1. A matriz visual com quatro fotografias públicas e uma fixture vertical RGBA está documentada no [registro do Final Candidate](VINTAGE_FINAL_CANDIDATE.md).

## Catálogo oficial e Polaroid

Lint, typecheck, build, 54 testes unitários e 31 E2E passaram em Chrome no Windows. A suíte cobre lista pública de seis filtros, nome e dimensões do PNG por estilo, comparação pixel a pixel com a prévia de mesmo tamanho, restauração da intensidade e exportação offline. A Polaroid foi validada com quatro marcadores de canto e uma área transparente, preservados dentro da moldura. O modo de desenvolvimento mantém as regressões de variantes históricas e do laboratório.

Nas quatro cenas da [prancha](PRESET_CATALOG.md), as prévias do Vintage Classic oficial coincidiram pixel a pixel com as prévias registradas do Final Candidate antes da promoção. O PNG da Polaroid em Yosemite manteve 4892 × 3881 e saiu sem EXIF. Ao reduzir a exportação para 1280 × 1015 com amostragem bilinear, a diferença absoluta média em relação à prévia foi 1,13 por canal em 255 níveis RGB. Os testes de capacidade em aparelhos móveis físicos permanecem pendentes.

## Refinamento de Kodak 1970, Retro 1990 e Cinematic Vintage

Lint, typecheck, build, 55 testes unitários e 32 E2E passaram em Chrome para Windows. A cobertura inclui resposta seletiva de cor e luz, distinção das revisões, exportação com a marca v1 no modo de desenvolvimento, consistência da prévia de mesmo tamanho com PNG, alfa, dimensões, privacidade e regressões offline. Os três presets aprovados e os três baselines foram confrontados com prévias da etapa anterior no interior e na cena noturna e coincidiram em RGB. [Prancha, parâmetros e procedência](PRESET_CATALOG.md)

Em uma reabertura offline do build no Chrome 159, os três filmes refinados exportaram a paisagem em PNG de 1650 × 1100, com nomes corretos e sem bloco EXIF. Reduzindo o PNG para 1280 × 853 no navegador, as diferenças médias por canal RGB em 255 níveis em relação à prévia foram 1,11 para Kodak 1970, 1,20 para Retro 1990 e 0,76 para Cinematic Vintage.

## Interface definitiva

Passaram lint, typecheck, build, 55 testes unitários e 43 E2E no Chrome para Windows. Os 11 cenários específicos da interface também passaram na rodada após o ajuste final da barra de exportação.

A matriz E2E percorre 320 × 640, 360 × 800, 390 × 844, 412 × 915, 740 × 390, 820 × 1180 e 1440 × 900 CSS px. Cobre fotos verticais, horizontais e quadradas, ausência de rolagem horizontal da página, proporção das prévias e disponibilidade de Salvar foto. Também cobre seleção de filtros por teclado, foco de navegação, estados de comparação, preferência por movimento reduzido e contraste de pelo menos 4,5:1 nas combinações fundamentais do tema. O teste de miniaturas mantém um trabalho pendente e verifica que a troca de foto termina o Worker e preenche a galeria com a seleção mais recente. O teste de offline confirma que o selo some quando falta um recurso do cache.

As capturas da tela inicial e do editor foram feitas no Chrome com o build local, em 1440 × 900 e 390 × 844 CSS px. As fotografias foram importadas apenas na sessão da captura. Paisagem de Francesco Ungaro e retrato de Oyè ., sob licença Pexels. [Paisagem](https://www.pexels.com/photo/a-green-grass-field-and-trees-under-the-blue-sky-12871933/) · [Retrato](https://www.pexels.com/photo/joyful-portrait-of-a-smiling-black-woman-33170460/) · [Licença](https://www.pexels.com/license/)

### Medição preliminar

Cinco execuções por versão, no Chrome 159.0.8154.108 em Windows, viewport móvel simulado de 390 × 844 CSS px e a mesma paisagem JPEG de 1650 × 1100. Cada execução criou um contexto de navegador independente. O cronômetro incluiu a seleção de arquivo via Playwright e esperou o canvas visível. Na versão nova, o cronômetro da galeria esperou os seis canvases prontos. Os testes usaram o servidor local de desenvolvimento.

| Métrica | Antes | Depois |
| --- | ---: | ---: |
| Mediana até a prévia principal | 1.357 ms | 1.029 ms |
| Intervalo até a prévia principal | 842–1.365 ms | 863–1.674 ms |
| Mediana até as seis miniaturas | — | 1.093 ms |
| Mediana do tempo adicional para miniaturas em cada execução | — | 37 ms |

A mediana da prévia não indica regressão nessa amostra pequena. Houve variação entre execuções e o maior tempo observado subiu. O HTML, CSS e JS principais cresceram cerca de 4 kB com gzip, sem incluir Workers e recursos gráficos existentes. Os seis canvases de 160 × 160 teriam até 600 KiB de pixels RGBA, além do canvas de origem, dos buffers transitórios e do cache híbrido temporário quando necessário. A memória total do navegador não foi medida. A matriz usa emulação de viewport, sem aferição de aparelho físico, leitor de tela nativo ou instalação.

## Resultados da VM-07

A validação foi feita em Windows com Node.js 22.13.0 e Chrome 160.0.8195.19. Lint, typecheck, build de produção e os 55 testes unitários passaram. Os 49 testes E2E passaram em 2,9 minutos com `PLAYWRIGHT_CHANNEL=chrome` e `npx playwright test --workers=2 --timeout=90000 --reporter=dot`, usando o build de produção via preview local. Nas rodadas com três processos ocorreram expirações de tempo. O cenário de descarte do cache incompleto passou a aguardar a finalização assíncrona da limpeza.

Inclui manifesto e ícones adaptativos, convite de instalação controlado, modo standalone simulado, seis exportações offline a partir de uma nova importação, cache restrito aos recursos do build, remoção e recuperação de um item essencial, rejeição de uma atualização incompleta e ativação após fechar as abas. A exportação durante a espera da atualização continua disponível. O compartilhamento é simulado com um arquivo real produzido pelo exportador e inclui download de alternativa e troca do formato.

Um build extra em `/ensaio/` foi testado com perfil persistente do Chrome e emulação do Pixel 7. O Chromium não relatou impedimentos de instalabilidade. O Service Worker foi carregado no escopo correto e uma nova importação e exportação JPEG funcionaram com o perfil offline. Os testes de interface também cobrem viewports móveis em retrato e paisagem, tablet e desktop. A instalação pelo sistema, o retorno do seletor de fotos e de tarefas em segundo plano, o compartilhamento nativo e as áreas seguras de dispositivos físicos ficam para [o roteiro do Galaxy S23 e iOS](PWA.md).

## Preparação para o GitHub Pages

No Windows, o lint, o typecheck, os 55 testes unitários e o build passaram. Com `VINTAGE_BASE=/vintage-memories/`, os 49 E2E passaram em 1,5 minuto no Chrome com dois processos. A suíte usa a mesma base do artefato de publicação e inclui cache offline, reparo, atualização e exportação dos seis filtros. O build com a base padrão também passou pelos 10 testes selecionados do editor e da PWA.

## Validação da publicação

O primeiro pipeline do GitHub Actions executou lint, typecheck, 55 unitários, build e 49 E2E antes do deploy. No endereço HTTPS do Pages, cinco E2E passaram. Eles cobriram manifesto e ícones, JPEG e PNG, exportação dos seis filtros sem rede, cache experimental offline e recuperação de um essencial removido. A verificação independente conferiu os hashes dos 26 recursos do Service Worker, o escopo, o contexto HTTPS e a ausência de impedimentos de instalabilidade no Chromium com emulação móvel. Instalação e uso em aparelhos físicos ficam para a próxima etapa.

## VM-11 — Visualizador ampliado

Lint, typecheck, build, 58 testes unitários e 53 E2E passaram em Windows com Chrome e a base de publicação `/vintage-memories/`.

Os testes unitários verificam o enquadramento proporcional, a âncora da pinça e os limites de deslocamento. Os E2E verificam abertura, foco, Escape, atalhos, arraste, duplo toque e pinça pela entrada de toque do Chromium, rotação do viewport, comparação sem alterar a transformação e exportação PNG idêntica byte a byte. A prova offline usa uma imagem sintética de 1600 × 2200 e confere a decodificação adicional sob demanda e a liberação do canvas ao fechar.

Capturas do build no Chrome para Windows em 390 × 844 CSS px com emulação de toque e 1440 × 900 CSS px no desktop. O retrato de Oyè . e a paisagem de Francesco Ungaro reaproveitam as amostras cuja procedência está registrada no [catálogo](PRESET_CATALOG.md). O teste de regressão da pinça inicia um dedo sobre a prévia, espera a comparação temporária, acrescenta o segundo dedo e confirma que o visualizador abre e amplia no mesmo gesto. As capturas e as imagens de demonstração ficam fora do aplicativo. No retrato, a prévia do editor ocupou 350 × 437,5 CSS px. O HTML, CSS e JS principais do build em subdiretório cresceram cerca de 3,3 kB com gzip. O consumo total de memória em dispositivo físico permanece por medir.

## Auditoria da versão 1.0.0

Lint, typecheck, build de produção, 58 testes unitários e 54 E2E passaram em Windows, com Chrome e a base `/vintage-memories/`. A checagem local foi repetida após corrigir a recuperação offline e ajustar a asserção de arredondamento do PNG.

| Área | Verificação |
| --- | --- |
| Importação e exportação | Formatos estáticos, EXIF, arquivos inválidos, limites, cancelamento, transparência, nomes e ausência de metadados de origem. O teste do catálogo usa igualdade exata no alfa e nos pixels opacos, com tolerância de um nível RGB em pixels semitransparentes por arredondamento na recodificação pelo Canvas. Uma execução anterior mostrou 62 diferenças de um nível no canal verde, com alfa preservado. |
| Worker e memória | Revisão de cancelamento e liberação nas rotas de importação, exportação, miniaturas e detalhe. O visualizador limita o detalhe a 2 MP. O exportador processa em faixas e termina o Worker dedicado. A capacidade do encoder e o pico de memória variam por dispositivo. |
| Privacidade e segurança | Revisão do código de rede, persistência e cache. As requisições do aplicativo carregam recursos estáticos do próprio site. A foto não entra no cache; o compartilhamento de arquivo depende de ação explícita. A varredura local do histórico não retornou padrões de segredos, e o `npm audit` retornou zero vulnerabilidades conhecidas no lockfile. |
| Offline e atualização | Reprodução e correção da falha de recuperação após instalação inicial incompleta. Verificação de reparo, isolamento de versões, espera por fechamento das abas, manifesto e ícones. |
| Compatibilidade e acessibilidade | Navegação por teclado, foco, contraste, estados do editor, gesto com dois dedos e responsividade em Chromium. O responsável relatou avaliação inicial satisfatória do app publicado e do visualizador no Galaxy S23. iOS físico, outros Android, tecnologias assistivas nativas e capacidade sistemática de exportação em aparelhos ficam pendentes. |
| Conteúdo do build | Verificação de que screenshots, fixtures de teste, dados temporários e código fonte TypeScript ficam fora de `dist`. O Calibration Lab usa o conjunto experimental opcional. O aviso do runtime Vite acompanha a distribuição. |

O build para o GitHub Pages ocupa 3.500.923 bytes (3,34 MiB), dos quais 2.608.758 bytes (2,49 MiB) são recursos essenciais para o cache offline e 885.145 bytes (0,84 MiB) são recursos opcionais de desenvolvimento. A medida soma arquivos no disco e não inclui estruturas internas do navegador ou compressão HTTP.

### Benchmark da release em desktop

`npm run bench:export` com Vintage Classic, fixture sintética, Chrome 159.0.8154.108 em Windows, Intel Core i7-8750H, 16 GiB e Node.js 22.13.0. Cada formato tem duas medições por tamanho. Tempos totais são medianas e RSS adicional é o maior pico amostrado nos processos observados.

| Entrada | JPEG total | PNG total | Pico adicional de RSS JPEG / PNG |
| --- | --- | --- | --- |
| 2 MP | 1,26 s | 1,30 s | 5,4 / 56,8 MiB |
| 8 MP | 4,31 s | 4,39 s | 75,2 / 88,4 MiB |
| 12 MP | 5,52 s | 5,85 s | 113,4 / 95,2 MiB |
| 24 MP | 11,16 s | 10,77 s | 191,0 / 149,0 MiB |

Os oito cenários concluíram. O RSS é uma estimativa desktop e o benchmark não mede capacidade ou responsividade em celular físico.
