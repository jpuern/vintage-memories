# Catálogo de filtros

O Vintage Classic aprovado é o padrão do aplicativo. O seletor **Filtro** mostra os seis estilos e inicia cada um a 100%. O usuário pode ajustar a intensidade, alternar para a foto original, restaurar o padrão do filtro e exportar nas dimensões orientadas. Os cinco estilos complementares aguardam aprovação estética manual.

## Identidade e parâmetros

| Filtro | Gradação e textura | Nome na exportação |
| --- | --- | --- |
| Vintage Classic | Perfil de impressão âmbar aprovado. LUT tetraédrica 33³, grão de força 28 em escala 790, vinheta de 46%, textura de papel e desgaste periférico. Usa integralmente a configuração do Final Candidate. | `vintage-classic` |
| Kodak 1970 | Simulação de filme colorido. Saturação 112%, sombras com leve elevação, realces comprimidos e meios-tons quentes. Grão fino 14 em escala 980. | `kodak-1970` |
| Polaroid | Impressão instantânea com saturação 66%, sombras levemente frias, contraste moderado, realces creme e grão leve 9 em escala 880. Papel quase branco com margem mais larga na base. | `polaroid` |
| Retro 1990 | Curva de contraste de câmera compacta com meios-tons altos, sombras azuladas, leves tons magenta e saturação 117%. Grão 25 em escala 740, vinheta curta de 15% e 42 pontos sutis de poeira. | `retro-1990` |
| Classic Black & White | Mistura RGB 36/51/13 antes da curva monocromática, com pretos profundos e transição suave nos brancos. Grão acromático 19 em escala 875. | `classic-black-and-white` |
| Cinematic Vintage | Sombras verde-azuladas, meios-tons contidos e realces dourados. Saturação 80%, grão 8 em escala 1080 e vinheta de 12%. | `cinematic-vintage` |

### Curvas tonais

Cada par representa entrada e saída normalizadas. Os deslocamentos RGB atuam por faixa nas quatro simulações coloridas e reduzem sua ação em cores já intensas de acordo com a proteção cromática do estilo. Os pontos do Vintage Classic e as demais operações aprovadas constam no [registro do Final Candidate](VINTAGE_FINAL_CANDIDATE.md).

| Filtro | Curva | Deslocamento RGB em sombras, meios-tons e realces | Proteção cromática |
| --- | --- | --- | --- |
| Kodak 1970 | 0→0,041 · 0,15→0,149 · 0,48→0,508 · 0,76→0,807 · 1→0,974 | (1, 3, 3) · (14, 3, −12) · (8, 3, −9) | 42% |
| Polaroid | 0→0,071 · 0,20→0,234 · 0,53→0,567 · 0,80→0,807 · 1→0,955 | (−1, 4, 9) · (9, 4, 2) · (7, 3, −3) | 30% |
| Retro 1990 | 0→0,013 · 0,18→0,118 · 0,46→0,472 · 0,72→0,813 · 1→0,989 | (−7, −1, 14) · (5, −4, 9) · (2, 4, 7) | 41% |
| Classic Black & White | 0→0,027 · 0,16→0,118 · 0,48→0,472 · 0,76→0,823 · 1→0,977 | Curva aplicada após a mistura dos canais. | — |
| Cinematic Vintage | 0→0,032 · 0,17→0,125 · 0,49→0,469 · 0,76→0,794 · 1→0,966 | (−9, 8, 12) · (5, 1, −3) · (13, 4, −11) | 53% |

O catálogo usa as curvas, a gradação por faixa e a granulação do motor existente para os cinco novos estilos. A LUT autoral continua no Vintage Classic. O Classic Black & White aplica a mesma intensidade de grão aos três canais para manter a saída integralmente monocromática a 100%.

### Moldura instantânea

A Polaroid usa como margens nominais 4,9% nas laterais, 4,8% no topo e 13,5% na base, relativas ao lado menor. O motor calcula uma única escala para a foto caber dentro dessas margens, preenchendo o papel com RGB 248/245/237. O ajuste diminui proporcionalmente com a intensidade e 0% devolve o original. O papel ocupa apenas o perímetro. Os locais transparentes dentro da foto permanecem transparentes no PNG após o ajuste proporcional. Com JPEG, o fundo branco padrão preenche essas regiões. As dimensões orientadas permanecem idênticas às da entrada.

## Modo de desenvolvimento

Abra a página com `?dev=1` para incluir as variantes históricas, as etapas híbridas, o Final Candidate e o Calibration Lab na lista **Filtro**. O editor continua iniciando com o Vintage Classic oficial. O laboratório mantém importação/exportação de JSON v1 e v2, inclusive para reproduzir o acabamento aprovado. O modo pode ser usado no build offline depois que o cache for preparado.

## Prancha de avaliação

A prancha compara as seis prévias a 100% com o original, no Chrome para Windows. Foram utilizados um retrato, uma paisagem, um ambiente interno e uma cena noturna. Os arquivos de teste e a prancha ficam fora do repositório e do build.

- Retrato de Eileen Collins, NASA, em domínio público. [Astronaut, scikit-image](https://scikit-image.org/docs/0.26.x/api/skimage.data.html#skimage.data.astronaut)
- Paisagem de Yosemite, Ansel Adams, indicada como domínio público nos Estados Unidos. [Clearing Winter Storm, Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Clearing_Winter_Storm,_Yosemite_Valley.jpg)
- Interior com café, Rachel Michetti, CC0. [Coffee, scikit-image](https://scikit-image.org/docs/0.26.x/api/skimage.data.html#skimage.data.coffee)
- Lançamento noturno DSCOVR, SpaceX, em domínio público. [Rocket, scikit-image](https://scikit-image.org/docs/0.26.x/api/skimage.data.html#skimage.data.rocket)
