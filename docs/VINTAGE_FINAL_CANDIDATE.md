# Vintage Classic — Final Candidate

O Hybrid Reference Candidate a 100% foi escolhido como base deste refinamento. Os dois candidatos estão em **Comparação experimental**. O Final Candidate abre a 100%. Ao voltar para o Reference Candidate, o seletor mantém a intensidade atual para facilitar a comparação. O Vintage Classic v1 segue como padrão do editor. A aprovação visual do acabamento continua pendente.

## Parâmetros

A LUT 33³, o âmbar, a saturação, o grão, a textura de papel, a vinheta e a poeira do Reference Candidate foram reaproveitados. O acabamento altera cor e cobertura na posição de cada pixel. Dimensões, geometria, composição e transparência são preservadas. A mesma seed e o mesmo pipeline são usados na prévia e na exportação.

| Ajuste | Reference Candidate | Final Candidate |
| --- | --- | --- |
| Margem de papel | Abrasão do atlas, sem margem contínua | Largura nominal de 0,38% do lado menor. Dois campos determinísticos variam a espessura e a cobertura, com transição suave e largura compartilhada onde duas bordas se encontram. A abrasão do atlas aparece em trechos, com menos repetições por lado. |
| Abrasão de borda | Ganho 156%, escala 207%, opacidade 88%, RGB 242/212/161 | Ganho 128%, escala 185%, opacidade 84%, RGB 234/202/151. Escala mantém a margem proporcional e o ganho regula a cobertura. |
| Cantos | Ganho 139%, escala 145%, opacidade 84%, RGB 238/204/151 | Ganho 155%, escala 152%, opacidade 84%, RGB 237/204/153. Os quatro fragmentos recebem pesos 0,92, 0,85, 1 e 0,77 e a seed distribui sua posição. |
| Vincos | Ganho 166%, opacidade da luz 72%, RGB 235/209/166. Sombra RGB 105/70/48. | Ganho 149%, luz 60%, RGB 224/195/153. Sombra RGB 111/78/51. A escala e o alinhamento das máscaras foram preservados. A margem e os cantos são compostos depois para suavizar o encontro dos vincos com a borda. |
| Luminosidade | Curva adicional neutra | A curva pós-LUT acrescenta 0,012 na luminância de 50% e 0,010 na de 75%, cerca de 3 e 2,5 níveis RGB. A curva mantém os pontos de 0%, 25% e 100%, preservando sombras profundas e o extremo dos realces. |

A margem mistura o tom de papel com a foto e mantém transição de cobertura ajustada à escala da prévia. A intensidade 0% desativa o acabamento junto aos demais efeitos.

## Comparação e laboratório

- Selecione **Vintage Classic — Final Candidate** e exporte em PNG ou JPEG. A saída a 100% recebe um nome como `foto-vintage-classic-final-candidate-100.png`.
- Passe para **Hybrid Reference Candidate** para comparar o acabamento na mesma foto e intensidade.
- Em **Calibration Lab**, use **Carregar Final Candidate** para reproduzir os parâmetros a 100%. Os controles existentes de desgaste, escala, opacidade, curva tonal e ativação das camadas também se aplicam ao perfil final.
- **Exportar JSON** e **Importar JSON** preservam o perfil final, a intensidade e os ajustes. O perfil final usa o JSON v2 com `profile: "final"`. Configurações anteriores continuam em v1, com a transformação e a identificação originais.

## Fotografias de avaliação

As imagens públicas abaixo foram usadas em avaliação local, além das fixtures do repositório. Nenhuma dessas fotografias integra o Git ou o build.

- Retrato quadrado de Eileen Collins, fotografia da NASA em domínio público, na amostra `astronaut`. [scikit-image](https://scikit-image.org/docs/0.26.x/api/skimage.data.html#skimage.data.astronaut)
- Interior com café, fotografia de Rachel Michetti cedida pelo Pikolo Espresso Bar, CC0, na amostra `coffee`. [scikit-image](https://scikit-image.org/docs/0.26.x/api/skimage.data.html#skimage.data.coffee)
- Paisagem de exterior com áreas claras e escuras, `Clearing Winter Storm, Yosemite Valley`, de Ansel Adams, indicada como domínio público nos Estados Unidos. [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Clearing_Winter_Storm,_Yosemite_Valley.jpg)
- Exterior noturno, lançamento DSCOVR/Falcon 9. Fotografia liberada pela SpaceX em domínio público, na amostra `rocket`. [scikit-image](https://scikit-image.org/docs/0.26.x/api/skimage.data.html#skimage.data.rocket)
- Fixture vertical `portrait-alpha.png`, sintética, para dimensões pequenas e transparência.

### Resultado da comparação a 100%

Medições nas exportações PNG do Chrome em Windows. O erro é a diferença absoluta média por canal RGB em 255 níveis, em relação à prévia do próprio Final Candidate. Quando o tamanho difere, a exportação é reduzida por amostragem bilinear para a comparação. A coluna de luz registra a diferença média, em níveis RGB, na região central de 60% da imagem entre o Final Candidate e o Reference Candidate. A margem é analisada nos recortes ampliados.

| Caso | Prévia | PNG integral | Erro médio RGB | Luz no centro |
| --- | --- | --- | ---: | ---: |
| Retrato NASA | 512 × 512 | 512 × 512 | 0,00 | +1,52 |
| Interior com café | 600 × 400 | 600 × 400 | 0,00 | +0,94 |
| Yosemite | 1280 × 1015 | 4892 × 3881 | 2,17 | +1,22 |
| Exterior noturno | 640 × 427 | 640 × 427 | 0,02 | +0,14 |
| Fixture RGBA vertical | 48 × 72 | 48 × 72 | 0,00 | +1,15 |

A fixture preservou todos os valores de alfa. Os recortes de retrato, paisagem e exterior noturno mostram continuidade maior da margem e menor contraste nos vincos visíveis. A variação da luz no centro ficou menor na cena noturna. O comportamento em dispositivos móveis físicos aguarda aferição.
