# Recursos gráficos autorais v1

O pacote experimental `vintage-hybrid-authored-v1` usa cinco matrizes PNG fornecidas pelo responsável do Vintage Memories, produzidas com auxílio do ChatGPT durante o desenvolvimento. A autorização desta etapa abrange integração, versionamento local e avaliação. A autorização de redistribuição externa e os termos aplicáveis aos insumos devem ser confirmados antes de uma publicação. As matrizes foram preservadas no local de origem, sem alterações. O repositório recebe os derivados e o script de preparação. Os recursos são superfícies e máscaras e dispensam fotografias pessoais.

## Inventário das matrizes

Todas as origens tinham 8 bits por canal. As máscaras tinham transparência real. As quatro vieram com pixels de alfa zero e alfa parcial. Somente bordas e cantos continham também pixels de alfa 255, em quantidade reduzida.

| Matriz | Dimensões e proporção | Canais e bytes | Inspeção |
| --- | --- | --- | --- |
| PM-1.png | 1254 × 1254, 1:1 | PNG RGB, 2.645.255 B | Fibras finas, leve componente cromática e variação de fundo. Mediana de luminância 158. |
| PM-2.png | 2172 × 724, 3:1 | PNG RGBA, 994.864 B | Quatro tiras, com cristas brancas contínuas e resíduos com alfa baixo. Alfa médio 17,15 de 255. |
| PM-3.png | 1254 × 1254, 1:1 | PNG RGBA, 621.518 B | Quatro cantos orientados para cima e à esquerda, com folga na âncora e áreas claras amplas. Alfa médio 36,27 de 255. |
| PM-4.png | 1774 × 887, 2:1 | PNG RGBA, 326.714 B | Duas linhas de dobras. O traço claro veio à esquerda e o escuro à direita. Os limites dos dois traços diferem dentro de cada linha. Alfa médio 1,72 de 255. |
| PM-5.png | 1254 × 1254, 1:1 | PNG RGBA, 166.610 B | Pontos, riscos finos e um halo de alfa quase nulo. Alfa médio 0,11 de 255. |

SHA-256 das matrizes em ordem PM-1 a PM-5.

```text
060f73902649a569f83d8f1f42657de3e9f3aa16031c8a8da0fc7162e572afcc
d907b014cf6316670bf9bc94b034a4bdaf9ec638ba37bb229f60adc9c21233a3
24c7fef801eeaadecfd680c03934f5f419ddb4ed1caceebaf51aca798b0a83cb
f2b1d040f4df27b8aec69d2cf5858a048198aa934c559477c42b0352929b99f0
b0b5cfa22cb45b70d51443931d9ffe9b9413d096786837bd2988bf1264030c67
```

## Derivados e transformações

| Arquivo | Dimensões e formato | Bytes | Preparação |
| --- | --- | ---: | --- |
| `paper/papel-neutro.webp` | 2048 × 2048, WebP sem perdas, RGB cinza opaco | 1.489.256 | Remoção de crominância e iluminação de baixa frequência, relevo centrado em 128, mistura periódica e correção de borda após reamostragem. |
| `masks/abrasao-bordas.png` | 2048 × 512, PNG RGBA | 134.687 | Quatro recortes por faixa, escala quase isotrópica, remoção do fundo, atenuação da linha contínua e das duas pontas. A aresta externa fica no topo de cada faixa de 128 px. |
| `masks/cantos-assimetricos.png` | 1024 × 1024, PNG RGBA | 66.681 | Quatro células de 512 × 512. Cada recorte foi ancorado no topo esquerdo e reduzido proporcionalmente. Áreas de abrasão assimétricas e transição mais suave dentro da imagem. |
| `masks/vincos-rachaduras.png` | 1024 × 512, PNG RGBA | 26.755 | Dois traços separados por linha, cada um reamostrado uma vez a partir do traço claro da origem. Coluna esquerda com sombra mais suave e larga, direita com luz mais fina, ambas na mesma geometria de 512 × 256. |
| `masks/poeira-imperfeicoes.png` | 512 × 512, PNG RGBA | 3.871 | Limpeza de alfa baixo, reamostragem e ganho moderado para partículas pequenas. O alfa é zero em 99,75% da superfície. |

Os PNG têm RGB branco fixo, inclusive quando o alfa é zero. Nenhuma máscara final tem pixels de alfa 255. O papel tem canais R, G e B iguais e mediana 128. O aumento de 1254 para 2048 px acomoda o contrato de amostragem e preserva as fibras disponíveis na matriz. A inspeção usa planos extraídos e verificação dos pixels nas emendas. Os derivados são gravados sem EXIF, ICC ou XMP.

Repita a preparação com Python, Pillow e NumPy de desenvolvimento. O script localiza a matriz pelo sufixo e valida os derivados. Nenhuma dessas ferramentas é dependência de produção.

```powershell
python scripts/prepare-authored-hybrid.py "$env:USERPROFILE/Downloads" public/hybrid/vintage-hybrid-authored-v1
```

## Integração e leitura visual

Os dois grupos compartilham os cubos, as opacidades, os modos de mesclagem e a família de seed. LUT e LUT + grão são controles comuns para comparação. LUT + papel isola a diferença da superfície. Na composição completa, os derivados autorais acrescentam fibras menos regulares, abrasão estreita e localizada, cantos com extensões distintas e vincos derivados de um mesmo traço. As imagens de referência e de avaliação do usuário permanecem fora do projeto.

Há quatro etapas em cada grupo de **Comparação experimental**. Vintage Classic v1 continua como padrão e as três variantes anteriores permanecem disponíveis. A avaliação estética das exportações fica com o responsável pelo produto.

## Orçamento e ciclo de vida

Os cinco derivados somam **1.721.250 B**. Incluindo as duas LUTs compartilhadas, o pacote autoral lógico soma **1.966.350 B (1,88 MiB)**. O build local com os dois pacotes soma **2.606.395 B (2,49 MiB)** de gráficos e LUTs, contados uma vez por arquivo. A meta comprimida de 2 MiB é atendida pelo conjunto autoral. O total offline excede a meta se os dois conjuntos experimentais forem tratados como um único pacote. Uma distribuição com um único pacote após revisão visual eliminaria essa duplicação de superfícies.

Os buffers da composição autoral completa somam **8.691.611 B (8,29 MiB)** por contexto. A composição sintética usa 2.334.619 B (2,23 MiB). São medições de LUT ativa, planos e níveis reduzidos, sem a imagem, scratch de Canvas, bitmap ou memória interna do navegador. A prévia autoral libera o cache de recursos quando termina de preparar a composição e reaproveita os pixels preparados para mudar a intensidade. A troca de pacote invalida o cache do contexto, e o Worker de exportação termina após a codificação. Se uma nova prévia autoral for preparada durante uma exportação autoral ativa, dois conjuntos completos podem coexistir temporariamente, com limite estimado de 16,58 MiB em planos e LUTs. A situação ainda precisa de aferição em dispositivos móveis reais.
