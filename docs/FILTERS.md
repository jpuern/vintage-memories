# Motor e estilos fotográficos

## Presets iniciais

| ID estável | Estilo | Direção de referência |
| --- | --- | --- |
| `vintage-classic` | Vintage Classic | Calor e sépia, cores envelhecidas, contraste suave, grão, papel, poeira e pequenos arranhões, bordas gastas e vinheta suave. Lembrança de álbum de família. |
| `kodak-1970` | Kodak 1970 | Calor, saturação moderada, grão de filme e sombras elevadas. |
| `polaroid` | Polaroid | Cores suaves, contraste reduzido e moldura branca instantânea com margem inferior mais larga. |
| `retro-1990` | Retro 1990 | Cores de câmera compacta, grão e imperfeições discretas, com vazamento de luz suave. |
| `classic-bw` | Classic Black & White | Luminância monocromática em intensidade máxima, contraste clássico e grão analógico neutro. |
| `cinematic-vintage` | Cinematic Vintage | Tonalização sutil de sombras e altas luzes, contraste suave e saturação contida. |

Os nomes são rótulos descritivos dos estilos. Usar tipografia da interface e materiais próprios para os controles.

## Pipeline

1. **Tonalidade e cor.** Aplicar curvas tonais, contraste, fade, saturação, temperatura, sépia e color grading a partir de parâmetros independentes por preset. As suboperações neutras têm valores de identidade.
2. **Características analógicas.** Aplicar film grain, vignette, light leaks, dust, scratches, paper texture e aged borders. Derivar deterministicamente a seed da fonte, por exemplo com um hash versionado de bytes do arquivo, e calculá-la uma vez por importação. Derivar a seed de cada efeito a partir da seed da fonte e do ID estável do efeito. Conservar essas seeds na sessão. Usar coordenadas normalizadas no enquadramento orientado, com o centro do pixel representado por `(x + 0,5) / largura` e `(y + 0,5) / altura`. A mesma posição e seed devem reproduzir a mesma amostra, independentemente de ordem, faixa ou resolução. Ajustar a amostragem do grão fino quando necessário para reduzir aliasing, mantendo escala, densidade e aparência comparáveis.
3. **Intensidade e moldura.** Interpolar o resultado dos efeitos em relação à foto original. A moldura tem sua largura modulada pela intensidade e mantém a imagem inteira proporcional dentro da área restante. Em 0, devolver os pixels decodificados da fonte, sem moldura. Preservar alfa onde o efeito não adiciona moldura.
4. **Saída.** Usar os mesmos parâmetros e ordem em prévia e exportação. Validar correspondência visual após redimensionar a exportação para a resolução de prévia. Comparar a distribuição do grão por região, pois a renderização em escalas diferentes pode variar em nível de pixel.

Ajuste de cor opera sobre os pixels decodificados. Texturas e marcas são procedurais, com opacidade contida e preferência por regiões periféricas. O motor usa a geometria orientada original, sem recortes, deformações ou mudanças nas feições e posições relativas das pessoas. Para Polaroid, encaixar toda a foto proporcionalmente dentro da moldura. As referências do Vintage Classic serão fornecidas durante a implementação e o refinamento. Usar fixtures sintéticas para a base técnica e amostras autorizadas de vários tons de pele, iluminações e formatos na calibração.
