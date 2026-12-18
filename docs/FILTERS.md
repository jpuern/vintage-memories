# Motor e estilos fotográficos

O [catálogo oficial](PRESET_CATALOG.md) contém o Vintage Classic aprovado e os cinco estilos em avaliação. As variantes históricas ficam disponíveis em `?dev=1`. A [avaliação experimental](VINTAGE_EVALUATION.md) registra a origem do trabalho.

## Leitura das referências do Vintage Classic

As duas imagens anexadas foram usadas como referência visual privada. A comparação foi feita pela aparência geral da impressão, com atenção às superfícies neutras, às áreas de cor e às marcas físicas. As fotos pessoais ficaram fora do repositório, dos testes e do build.

| Aspecto | Diferença observada | Tradução no preset |
| --- | --- | --- |
| Paleta e temperatura | O original tem cinzas neutros e cores frias reconhecíveis. Na referência, parede e piso passam a bege e âmbar, e os tons escuros ganham marrom. Ainda há vestígios de azul esverdeado e rosa. | Aquecer realces e meios-tons, reduzir saturação e adicionar sépia parcial. Usar gradação por faixa de luminância para conservar diferenças entre cores. |
| Contraste, curva e desbotamento | Os realces parecem bege de papel, com menos branco puro. As sombras têm densidade, mas a leitura dos detalhes continua possível. | Suavizar os extremos da curva, elevar suavemente a base das sombras, comprimir o topo e combinar com fade moderado. |
| Grão e material | Em superfícies relativamente planas, a referência apresenta granulação fina irregular e variação difusa de papel. | Somar grão dependente da luminância com campos de textura fina e manchas de baixa frequência em escalas diferentes. |
| Vinheta e envelhecimento | A periferia é mais escura, os cantos têm desgaste acentuado e há pequenas marcas claras e fios finos perto das bordas. | Aplicar vinheta gradual. Concentrar poeira, riscos afilados e manchas fora do centro. Clarear as fibras da borda irregular com uma camada estreita de papel. |
| Composição e detalhes | Há diferenças de contorno, enquadramento e objetos entre as imagens. | Limitar o tratamento à cor e à superfície da imagem orientada. Cada pixel de saída corresponde à mesma posição da foto original. |

O ponto de partida histórico do Vintage Classic v1 usa **85%**. A referência tem coloração intensa e desgaste evidente. A regulagem inicial mantém a leitura do conteúdo e deixa margem até 100% para quem quiser acentuar o efeito. A aprovação estética depende da avaliação do produto.

## Vintage Classic v1

O preset declara ID, nome, descrição, versão, ordem, parâmetros e faixa de intensidade. A configuração canônica está em [vintage-classic.ts](../src/engine/vintage-classic.ts).

| Ordem | Efeito | Valores iniciais a 100% |
| --- | --- | --- |
| 1 | Brilho, contraste, saturação, temperatura, sépia, curva, fade e gradação | Brilho +0,004, contraste 0,92, saturação 0,62, temperatura 0,56, sépia 0,49 e fade 0,075. Curva base em 0→0, 0,15→0,126, 0,50→0,496, 0,80→0,815 e 1→1. Sombras +0,012 e realces −0,044. |
| 2 | Textura de papel | Intensidade de 15 níveis RGB, com escala de 159 células no eixo maior e um segundo campo difuso. |
| 3 | Grão de filme | Amplitude de 14 níveis RGB, escala de 810 células e variação maior em meios-tons. |
| 4 | Vinheta | Início em raio normalizado de 0,52, atenuação máxima de 0,25 e leve aquecimento periférico. |
| 5 | Manchas | 12 manchas suaves, periféricas, com opacidade máxima de 0,15. |
| 6 | Poeira | 113 partículas claras ou escuras, com preferência pela periferia e opacidade máxima de 0,37 antes da filtragem pela amostragem. |
| 7 | Arranhões | 13 traços curtos afilados, preferencialmente periféricos e com opacidade máxima de 0,35. |
| 8 | Bordas gastas | Largura nominal de 0,63% do lado maior e raio de canto de 2,2%. Erosão irregular e tingimento de papel sem corte ou mudança de alfa. |

## Execução e consistência entre escalas

O núcleo opera sobre buffers RGBA com dimensões fixas. A interface lê o Canvas original uma vez por sessão. O Worker calcula o efeito completo na primeira intensidade positiva, guarda o resultado e interpola entre os pesos 0% e 100% nos ajustes subsequentes. Em 0%, o editor mostra o próprio Canvas original. O alfa da fonte permanece intacto em todos os níveis.

Uma seed é derivada do tamanho e de três janelas de até 16 KiB do arquivo. A seed, o ID e a versão do preset determinam as subseeds por efeito. Alterações de intensidade conservam a distribuição; outra codificação da mesma foto pode gerar outra seed. Os campos, a vinheta e as marcas usam coordenadas normalizadas no quadro orientado, com posições globais também em renderizações por faixa.

Grão fino e cobertura de marcas subpixel ajustam amplitude ou cobertura conforme o tamanho da amostra. O redimensionamento e o arredondamento para pixels inteiros também mudam a amostra exata. A VM-04 reutiliza o preset, a seed, a intensidade e as coordenadas da foto orientada em resolução original. O teste redimensiona o PNG exportado para comparar com a prévia. Grão, poeira e arranhões finos podem ter outra cobertura por pixel. A compressão JPEG também pode suavizar detalhes finos. O refinamento definitivo usa as saídas em resolução integral.

## Catálogo

| ID estável | Estilo | Estado |
| --- | --- | --- |
| `vintage-classic` | Vintage Classic | Implementado e funcionalmente aprovado na VM-03. Refinamento visual final previsto após avaliação dos arquivos exportados. |
| `kodak-1970` | Kodak 1970 | Planejado para VM-05. Calor, saturação moderada, grão de filme e sombras elevadas. |
| `polaroid` | Polaroid | Planejado para VM-05. Cores suaves e moldura branca que acomoda a foto inteira. |
| `retro-1990` | Retro 1990 | Planejado para VM-05. Cores de câmera compacta, grão e vazamento de luz suave. |
| `classic-bw` | Classic Black & White | Planejado para VM-05. Luminância monocromática, contraste clássico e grão neutro. |
| `cinematic-vintage` | Cinematic Vintage | Planejado para VM-05. Tonalização sutil de sombras e realces. |

## Hybrid Reference Candidate

A LUT de referência, a ordem dos efeitos, os parâmetros e os intervalos do Calibration Lab constam no [registro de calibração](HYBRID_CALIBRATION.md). O candidato está disponível no seletor experimental para comparação com as versões existentes.

O [Vintage Classic — Final Candidate](VINTAGE_FINAL_CANDIDATE.md) preserva a gradação e ajusta a margem, os cantos, os vincos e a luminosidade de meios-tons e realces. Ambos os candidatos estão disponíveis para comparação e exportação.
