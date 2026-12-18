# Calibração do Vintage Classic Hybrid

**Estado:** candidato e laboratório experimentais. Avaliação estética das exportações em resolução integral pendente. O Vintage Classic v1 continua como padrão.

## Auditoria

A amostragem regional informada foi 180/179/171 na origem, 192/169/116 no v1, 202/183/166 na LUT existente, 196/177/161 na composição híbrida e 199/146/93 na referência. Os valores orientaram a direção cromática. As medições abaixo usam uma amostra sintética e dispensam alinhamento ou fitting na fotografia pessoal.

| Hipótese | Evidência |
| --- | --- |
| A LUT poderia estar enfraquecida mesmo a 100%. | O cubo existente aplicado isoladamente a 180/179/171 devolveu 201,33/182,51/166,55 em ponto flutuante, ou 201/183/167 após quantização. A 85%, o mesmo pixel resultou em 198/182/168. A diferença segue a interpolação configurada. |
| Poderia haver segunda mistura com a origem. | Prévia e exportação compartilham `blendIntensity`. Em 100%, a saída recebe diretamente o buffer filtrado. Em 0%, recebe o original. Apenas os valores intermediários interpolam. As misturas individuais de superfície atuam entre camadas processadas. |
| Domínio, ordem ou gamma poderiam estar incorretos. | No Chrome 159, `getImageData` declarou `srgb` e retornou 180/179/171/255 ao receber a mesma cor CSS. Leitura RGB16 little-endian, teste de cubo identidade e teste com eixos diferentes confirmam ordem R mais rápido, depois G e B. O interpolador usa códigos de entrada divididos por 255 e códigos de saída escalados de 16 para 8 bits. O caminho não contém outra conversão de gamma. A verificação de navegador usou uma amostra sRGB. |
| Curvas poderiam desfazer a transformação. | A composição híbrida anterior começa pela LUT e segue com grão, papel, vinheta e máscaras. Nenhuma curva pós-LUT traz as cores de volta à origem. A vinheta reduz mais os canais nas áreas periféricas e pode explicar parte da diferença entre as duas amostras informadas. |
| Cobertura, opacidade e escala poderiam limitar as marcas. | Alfa positivo em 14,29% do atlas de bordas, 6,76% do de cantos, 2,76% do de vincos e 0,25% do de poeira. O pico de alfa de bordas era 206 e o de cantos 196. Com as antigas opacidades, a cobertura máxima local antes da intensidade global ficava perto de 61% nas bordas e 55% nos cantos. A profundidade amostrada das faixas era de 1,5% do lado menor, com conteúdo em cerca de metade dessa profundidade. |
| O papel poderia desaparecer na prévia. | A matriz tem mediana 128 e percentis 1 e 99 em 117 e 139. Soft Light usa um desvio pequeno em torno do neutro, atenuado pela luminância. O motor mantém posição e repete o papel uma vez por lado menor. Entre as amostragens em 900 × 600 e 1800 × 1200, o erro médio de 1.000 pontos da textura foi 1,33 em 255 níveis após aplicar os níveis pré-filtrados. Máscaras usam coordenadas normalizadas, com traços finos mais bem resolvidos na exportação. |

## Candidato

A LUT baseline foi preservada. `reference-33.rgb16le` usa 33³ com interpolação tetraédrica. A transformação foi escrita por faixas de luminosidade em sRGB, com sombras castanhas, meios-tons âmbar e transição para realces quentes. O contraste da rampa neutra varia por faixa. A contribuição dos desvios cromáticos é mais forte em cores saturadas, preservando parte de rosa e verde-água. A curva neutra foi verificada em todos os 256 códigos, junto a amostras de pele, rosa e verde-água. A única adição gráfica é o cubo binário de 215.622 bytes.

| Região plana sintética, 100% | RGB médio |
| --- | --- |
| Original | 180,00 / 179,00 / 171,00 |
| Hybrid autoral anterior, composição completa | 201,41 / 182,61 / 166,66 |
| Nova LUT isolada | 202,00 / 150,00 / 95,00 |
| Hybrid Reference Candidate, composição completa | 202,19 / 150,11 / 95,48 |

A comparação usa o mesmo centro plano da fixture em todas as saídas. O valor da referência pessoal representa outra região e serve como orientação cromática. O ensaio sintético compara direção de cor e amostragem e deixa a qualidade estética para a revisão em fotografias.

A sequência do candidato é LUT, ajustes tonais opcionais, grão, vinheta, papel, abrasão e cantos, sombra e luz dos vincos e poeira. Aplicar a vinheta antes da superfície permite escurecer a impressão e expor fibras claras na periferia. O grão sobe de 13 para 28, com frequência normalizada de 790. A vinheta sobe de 23% para 46%. A amostragem de bordas usa escala 207% e ganho 156%, com opacidade base 88%. Cantos usam escala 145%, ganho 139% e opacidade base 84%. O papel usa ganho tonal 270% e opacidade base 84%. Vincos usam escala 126%, ganho 166% e opacidades 57% para sombra e 72% para luz. Poeira usa ganho 125% e opacidade base 52%. A mesma seed rege prévia e exportação.

## Uso do Calibration Lab

Selecione **Calibration Lab** em **Comparação experimental**. O laboratório começa com os parâmetros do candidato. Use **Original** para comparar, **Salvar foto** para exportar PNG ou JPEG e **Restaurar calibração** para recuperar a configuração inicial com intensidade global de 100%. A intensidade geral do editor também está no JSON. O laboratório permanece em memória até a sessão encerrar. A opção **Exportar JSON** é a forma de reusar a calibração em outra sessão.

| Controle | Intervalo | Inicial |
| --- | ---: | ---: |
| Temperatura âmbar | −120 a 120 | 0 |
| Sépia | 0 a 100 | 0 |
| Saturação | 0 a 155% | 100% |
| Contraste | 45 a 165% | 100% |
| Curva tonal | −100 a 100 | 0 |
| Fade | 0 a 45% | 0 |
| Granulação | 0 a 70 | 28 |
| Intensidade do papel | 0 a 650% | 270% |
| Força da vinheta | 0 a 85% | 46% |
| Desgaste / escala das bordas | 0 a 300% / 30 a 380% | 156% / 207% |
| Desgaste / escala dos cantos | 0 a 300% / 30 a 290% | 139% / 145% |
| Vincos e rachaduras | 0 a 350% | 166% |
| Poeira e arranhões | 0 a 400% | 125% |
| Opacidade das camadas de superfície | 0 a 175% | 100% |

Os controles tonais começam neutros sobre a LUT. A curva tonal movimenta separadamente os quartos escuro e claro em torno do meio. O controle geral de opacidade afeta papel e máscaras. LUT, ajustes tonais, grão, papel, vinheta, bordas, cantos, vincos e poeira têm ativação independente. Nos extremos, as opções permitem desgaste intenso e valores fora da gama passam pela limitação RGB.

O JSON v1 contém intensidade inteira de 0 a 100, estados das camadas e valores inteiros de cada controle. A importação valida tipos e faixas e mantém os ajustes atuais quando o arquivo é rejeitado. O identificador curto deriva dos controles e estados ordenados canonicamente, com a intensidade no sufixo separado. O JSON e a foto exportada podem ser associados pelo mesmo identificador. Nenhum deles é enviado a serviços externos.

## Exportação, orçamento e validação

A exportação captura juntos foto, configuração, intensidade e formato no clique de salvar. O padrão é `foto-variante-estágio-intensidade.ext`, com estágio somente para variantes com estágios. O laboratório usa `foto-calibration-lab-identificador-intensidade.ext`. A base do nome é normalizada e extensões fotográficas repetidas são removidas.

A composição candidata carregou 1.936.872 bytes comprimidos e 8.691.611 bytes de planos, níveis reduzidos e LUT ativa. Os dois cubos de 33³ são alternativas, e a troca invalida o cache que usava o outro. O build experimental com os dois pacotes e todos os cubos soma 2.822.017 bytes de recursos gráficos e LUTs. O laboratório mantém o cache por foto para reaproveitar os planos entre ajustes. Uma exportação simultânea pode duplicar temporariamente esses planos, além do Canvas e dos buffers da fotografia. Desempenho e memória em aparelhos reais aguardam validação.

O PNG sintético integral de 1800 × 1200 redimensionado para a prévia de 900 × 600 teve erro absoluto médio de 2,50 por canal RGB em 255 níveis no candidato a 100%. Em dimensões iguais, o E2E do laboratório verificou igualdade pixel a pixel com o PNG, incluindo alfa. O E2E também verificou reabertura e exportação do candidato offline e alteração de estilo, intensidade e formato com um download em andamento.

O [Final Candidate](VINTAGE_FINAL_CANDIDATE.md) pode ser carregado no laboratório a 100%. O JSON v2 identifica o novo perfil. O JSON v1 conserva o perfil e o identificador anteriores.
