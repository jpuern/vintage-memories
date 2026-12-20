# Catálogo de filtros

A versão estável 1.0.0 usa os seis filtros aprovados na revisão do MVP. As configurações do catálogo ficaram congeladas para o lançamento. Variantes e calibrações do laboratório continuam acessíveis no modo de desenvolvimento.

O Vintage Classic aprovado é o padrão do aplicativo. A galeria **Filtros** mostra os seis estilos e inicia cada um a 100%. O usuário pode ajustar a intensidade, alternar para a foto original, restaurar o padrão do filtro e exportar nas dimensões orientadas. Os seis presets estão aprovados para o MVP. Os parâmetros desta tabela são os mesmos usados na interface definitiva.

## Identidade e parâmetros

| Filtro | Gradação e textura | Nome na exportação |
| --- | --- | --- |
| Vintage Classic | Perfil de impressão âmbar aprovado. LUT tetraédrica 33³, grão de força 28 em escala 790, vinheta de 46%, textura de papel e desgaste periférico. Usa integralmente a configuração do Final Candidate. | `vintage-classic` |
| Kodak 1970 | Filme colorido com verdes oliva, azuis menos elétricos, sombras ligeiramente desbotadas e realces marfim. Saturação-base 106%, grão fino 19 em escala 970. | `kodak-1970` |
| Polaroid | Impressão instantânea com saturação 66%, sombras levemente frias, contraste moderado, realces creme e grão leve 9 em escala 880. Papel quase branco com margem mais larga na base. | `polaroid` |
| Retro 1990 | Cópia de laboratório com contraste de câmera compacta, sombras azul-violeta e meios-tons levemente magenta. Saturação-base 103%, grão 31 em escala 710, vinheta de 7% e 42 pontos sutis de poeira com opacidade de 17%. | `retro-1990` |
| Classic Black & White | Mistura RGB 36/51/13 antes da curva monocromática, com pretos profundos e transição suave nos brancos. Grão acromático 19 em escala 875. | `classic-black-and-white` |
| Cinematic Vintage | Sombras verde-azuladas, meios-tons contidos e realces dourados. Saturação-base 79%, grão 12 em escala 1040 e vinheta de 13%. | `cinematic-vintage` |

### Curvas tonais

Cada par representa entrada e saída normalizadas. Os deslocamentos RGB atuam por faixa nas quatro simulações coloridas e reduzem sua ação em cores já intensas de acordo com a proteção cromática do estilo. Os pontos do Vintage Classic e as demais operações aprovadas constam no [registro do Final Candidate](VINTAGE_FINAL_CANDIDATE.md).

| Filtro | Curva | Deslocamento RGB em sombras, meios-tons e realces | Proteção cromática |
| --- | --- | --- | --- |
| Kodak 1970 | 0→0,054 · 0,18→0,174 · 0,43→0,457 · 0,70→0,752 · 0,89→0,901 · 1→0,952 | (5, 3, 0) · (20, 7, −15) · (13, 7, −13) | 37% |
| Polaroid | 0→0,071 · 0,20→0,234 · 0,53→0,567 · 0,80→0,807 · 1→0,955 | (−1, 4, 9) · (9, 4, 2) · (7, 3, −3) | 30% |
| Retro 1990 | 0→0,025 · 0,13→0,095 · 0,35→0,313 · 0,62→0,670 · 0,79→0,843 · 0,94→0,938 · 1→0,974 | (−2, −7, 19) · (8, −7, 11) · (2, 1, 7) | 38% |
| Classic Black & White | 0→0,027 · 0,16→0,118 · 0,48→0,472 · 0,76→0,823 · 1→0,977 | Curva aplicada após a mistura dos canais. | — |
| Cinematic Vintage | 0→0,044 · 0,14→0,117 · 0,38→0,334 · 0,60→0,585 · 0,82→0,827 · 0,94→0,919 · 1→0,944 | (−14, 10, 15) · (6, 1, −5) · (18, 8, −14) | 42% |

O catálogo usa as curvas, a gradação por faixa e a granulação do motor existente. A LUT autoral continua no Vintage Classic. O Classic Black & White aplica a mesma intensidade de grão aos três canais para manter a saída integralmente monocromática a 100%.

### Resposta cromática dos filmes refinados

| Filtro | Dessaturação de sombras | Dessaturação de realces | Compressão de croma | Proteção de cores quentes |
| --- | ---: | ---: | ---: | ---: |
| Kodak 1970 | 13% | 25% | 19% | 25% |
| Retro 1990 | 9% | 16% | 25% | 41% |
| Cinematic Vintage | 28% | 12% | 20% | 73% |

Os percentuais são limites das contribuições graduais no motor. A compressão atua mais nas cores de croma alto. A proteção usa apenas a cor de cada pixel para conter desvios em tons quentes moderados, incluindo muitos tons de pele. As versões refinadas atenuam a gradação nas extremidades da curva. O Kodak usa também mistura entre canais com correção de luminância. Suas linhas RGB são `[1.015, 0.105, -0.12]`, `[0.055, 0.94, 0.005]` e `[0.14, -0.10, 0.96]`. Essa operação desloca a vegetação em direção ao oliva e reduz o azul intenso junto da compressão de croma.

O Retro v1 usava 117% de saturação global. A revisão adota 103% e comprime as cores mais intensas para evitar o aspecto digital observado nos azuis e vermelhos. A estética de compacta vem da curva, do desvio cromático e do grão. A vinheta foi reduzida. A composição e a iluminação de origem são preservadas nos três filmes.

O Cinematic separa mais as faixas de sombra e de luz com uma transição suave e limita o desvio sobre cores quentes de croma moderado. As curvas por estilo e a gradação seletiva já cobrem esse controle. O processamento dispensa novas LUTs e arquivos de recursos.

### Moldura instantânea

A Polaroid usa como margens nominais 4,9% nas laterais, 4,8% no topo e 13,5% na base, relativas ao lado menor. O motor calcula uma única escala para a foto caber dentro dessas margens, preenchendo o papel com RGB 248/245/237. O ajuste diminui proporcionalmente com a intensidade e 0% devolve o original. O papel ocupa apenas o perímetro. Os locais transparentes dentro da foto permanecem transparentes no PNG após o ajuste proporcional. Com JPEG, o fundo branco padrão preenche essas regiões. As dimensões orientadas permanecem idênticas às da entrada.

## Modo de desenvolvimento

Abra a página com `?dev=1` para incluir as variantes históricas, as etapas híbridas, o Final Candidate, o Calibration Lab e as três versões de filme v1 na lista **Filtro**. O editor continua iniciando com o Vintage Classic oficial. O laboratório mantém importação/exportação de JSON v1 e v2, inclusive para reproduzir o acabamento aprovado. O modo pode ser usado no build offline depois que o cache for preparado. Os baselines conservam os efeitos e as seeds históricas e exportam com a marca `-v1`, como `foto-kodak-1970-v1-100.jpg`. Os três filtros refinados mantêm seus identificadores públicos.

## Prancha de avaliação

A prancha do refinamento compara o original, os três baselines e os três filmes refinados a 100% no Chrome para Windows. As imagens são coloridas. O conjunto inclui retrato vertical, fotografia familiar, vegetação e céu, interior e exterior noturno. Os arquivos de teste e a prancha ficam fora do repositório e do build.

- Retrato de Oyè ., família de Orione Conceição e paisagem de Francesco Ungaro. [Retrato](https://www.pexels.com/photo/joyful-portrait-of-a-smiling-black-woman-33170460/) · [Família](https://www.pexels.com/photo/family-sitting-on-grass-in-the-park-8236405/) · [Paisagem](https://www.pexels.com/photo/a-green-grass-field-and-trees-under-the-blue-sky-12871933/) · [Licença Pexels](https://www.pexels.com/license/)
- Interior com café, Rachel Michetti, CC0. [Coffee, scikit-image](https://scikit-image.org/docs/0.26.x/api/skimage.data.html#skimage.data.coffee)
- Lançamento ao anoitecer, imagem da SpaceX em domínio público. [Rocket, scikit-image](https://scikit-image.org/docs/0.26.x/api/skimage.data.html#skimage.data.rocket)

A tabela registra a diferença absoluta média por canal RGB, em uma escala de 0 a 255, entre o baseline e a revisão da mesma prévia. Os valores documentam a mudança de pixels que antecedeu a aprovação visual.

| Cena | Kodak 1970 | Retro 1990 | Cinematic Vintage |
| --- | ---: | ---: | ---: |
| Retrato | 4,28 | 7,03 | 3,65 |
| Família | 6,04 | 8,10 | 4,34 |
| Vegetação e céu | 6,91 | 7,36 | 5,00 |
| Interior | 9,84 | 12,86 | 6,86 |
| Cena noturna | 5,41 | 6,20 | 3,37 |

A leitura visual mostra menos saturação nos vermelhos e azuis intensos do Retro, separação mais quente no Kodak e mudanças mais contidas no Cinematic, sobretudo no retrato e na cena noturna. No interior e na cena noturna, as três versões v1 e os três filtros aprovados coincidiram pixel a pixel em RGB com as prévias registradas na etapa anterior.
