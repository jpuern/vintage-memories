# Recursos autorais do Vintage Classic Hybrid

O laboratório compartilha a LUT autoral entre os pacotes sintético e autoral. O pacote de recursos gráficos integrados e os detalhes de autoria, preparação e orçamento estão no [inventário do pacote autoral v1](HYBRID_AUTHORED_V1.md). A escolha estética depende da avaliação das exportações.

## Armazenamento e autoria

O pacote experimental está em `public/hybrid/vintage-hybrid-fixture-v1/`, dividido em `lut/`, `paper/` e `masks/`. O contrato de nome, tamanho, canal e orçamento está em [manifest.ts](../src/resources/hybrid/manifest.ts). Trocar dimensões ou layout exige atualizar o contrato e versionar o pacote. Usar nomes em minúsculas separados por hífen e evitar sobrescrever um pacote publicado. Conservar matrizes, origem, autor, licença ou autorização, técnica de produção e versão dos derivados no inventário do conjunto definitivo. Os arquivos de avaliação foram gerados por scripts deste projeto e dispensam fotografias pessoais ou material de terceiros.

Os planos de papel são cinza em sRGB normalizado, opacos e sem perfil de cor exótico. A referência de relevo é o valor neutro 128. Máscaras usam RGB branco fixo e cobertura no alfa, de 0 para ausência a 255 para cobertura total. A cor final é responsabilidade do motor. Guardar os traços e fiapos no alfa em vez de colá-los sobre um fundo branco opaco. Evitar bordas com franjas de cor e metadados embutidos nos derivados. O atlas usa células independentes e margens internas, mantendo as junções fora das áreas visíveis.

## Especificação para produção

| Arquivo sugerido | Dimensões e formato | Canais e fundo | Conteúdo e finalidade |
| --- | --- | --- | --- |
| `lut/amber-33.rgb16le` | 33³ amostras, binário RGB de 16 bits little-endian | Três canais sRGB codificados de entrada e saída. Sem alfa nem fundo. | LUT final de gradação. Âmbar moderado em meios-tons, sombras castanhas, creme nos realces e preservação parcial de rosa, verde-água e pele. |
| `lut/amber-17.rgb16le` | 17³ amostras, mesmo formato | Sem alfa nem fundo. | Derivado leve da mesma transformação para comparar qualidade e peso. |
| `paper/papel-neutro.webp` | 2048 × 2048, WebP sem perdas. Avaliar PNG cinza com pixels equivalentes. | Cinza opaco, fundo uniforme próximo a 128, sem alfa. | Papéis fotográficos reais ou autorais sem imagem impressa. Relevo fino, fibra irregular e emendas contínuas. |
| `masks/abrasao-bordas.png` | 2048 × 512, PNG RGBA 8 bits em quatro tiras de 128 px | Alfa da abrasão sobre fundo transparente, cor branca fixa. | Trechos retos descontínuos e fibras. O topo de cada faixa representa a aresta externa. |
| `masks/cantos-assimetricos.png` | 1024 × 1024, PNG RGBA 8 bits em quatro células de 512 × 512 | Transparentes fora da abrasão e das fissuras. RGB branco fixo. | Quatro amostras distintas, normalizadas para que o encontro das bordas esteja no canto superior esquerdo de cada célula. |
| `masks/vincos-rachaduras.png` | 1024 × 512, PNG RGBA 8 bits com quatro células de 512 × 256 | Alfa; coluna esquerda para escurecer e direita para clarear. Fundo transparente em ambas. | Duas dobras em linhas distintas. As duas metades de cada linha partilham exatamente a mesma origem, escalas e ângulo. |
| `masks/poeira-imperfeicoes.png` | 512 × 512, PNG RGBA 8 bits | Fundo transparente e partículas em alfa. RGB branco fixo. | Pontos esparsos, microabrasões e arranhões finos ocasionais, sem padrão regular. |
| Granulação analógica | Campo procedural baseado na seed | Sem arquivo ou alfa próprio. | Ruído de luminância independente das fibras. Se testarmos uma digitalização no futuro, será um recurso separado e opcional. |

## Pós-processamento e integração

- **LUT.** Manter a função autoral editável e gerar os dois cubos a partir dela. Validar o domínio SDR sRGB, o comprimento e a ordem do binário. Para cada amostra, vermelho varia mais rapidamente, seguido de verde e azul. Preparar rampas de neutros, pele e cores frias para detectar degraus e clipping. A LUT sai de `scripts/author-hybrid-luts.mjs`, sem PNG intermediário nem fitting em fotos pessoais.
- **Papel.** Excluir manchas amplas, eliminar dominante, recentrar em 128, ajustar o contraste do relevo e preparar repetição sem emenda. Cortar a matriz antes de redimensionar. Comparar compressão sem perdas e inspecionar junções. O motor extrai um plano e gera níveis reduzidos por média. Aplica Soft Light com amplitude modulada por luminância.
- **Bordas.** Recortar fragmentos; manter a escala transversal; normalizar a aresta em cada linha; remover o fundo e converter o material exposto em alfa. O motor percorre as margens em coordenadas do lado menor e alterna trechos do atlas pela seed. A mistura direta revela a cor da fibra sem recortar a imagem.
- **Cantos.** Separar os quatro fragmentos e normalizar orientação e âncora. Garantir que as células não se contaminem na amostragem. A transformação usa escalas uniformes em ambas as direções e reflete as coordenadas por canto.
- **Vincos.** Separar luminosidade positiva e negativa em alfas alinhados; testar as duas máscaras sobre cinza de referência. O motor lê o par em coordenadas idênticas e usa Multiply e Screen. Poeira e imperfeições recebem peso periférico e baixo contraste.
- **Validação.** Comparar tamanhos e canais depois da decodificação, inspecionar planos extraídos, repetir a amostragem perto das emendas e comparar a exportação reduzida com a prévia. Medir o pacote e os níveis residentes antes de promover uma versão. Se a matriz definitiva estourar o orçamento, começar pela redução do papel para 1536 ou 1024 px ou pela retirada da poeira suplementar. Avaliar o ganho visual antes de mudar arquitetura ou elevar o limite.

## Ciclo de vida e offline

Cada contexto de processamento tem um cache de recursos decodificados, reaproveitado entre as etapas do laboratório daquela foto. O Worker da prévia termina ao remover ou trocar a foto. Uma renderização procedural libera os recursos híbridos no contexto ativo. A troca de pacote invalida os planos e a prévia autoral descarta seu cache de planos após cada preparação completa. O Worker de exportação mantém seu conjunto apenas pelo pedido e é encerrado ao final. O fallback usa o mesmo cache temporário no navegador. O decoder lê um arquivo por vez, extrai o plano e libera canvas e bitmap auxiliares.

A medição de residência soma `byteLength` dos planos escalares, dos níveis reduzidos e das LUTs no cache. A estatística não inclui canvas, fotografia, memória temporária do decoder ou memória de execução interna do navegador. O total comprimido do pacote inclui os dois cubos e todos os arquivos distribuídos. Para estimar prévia e exportação simultâneas, somar os dois caches. O protótipo carrega a LUT de 33³ na interface. O cubo de 17³ está disponível para comparação técnica.

O build de produção gera um service worker que prepara cache versionado do shell, Workers e pacote gráfico. Após a primeira abertura e instalação completa do cache, é possível reabrir o editor, importar e exportar sem rede. Fotos e derivados não fazem parte desse cache. O servidor de desenvolvimento continua voltado a edição com rede local. A interface de instalação e a matriz completa de compatibilidade ficam na fase de PWA.

### Ferramenta de preparação

O utilitário local scripts/prepare-hybrid-asset.py usa Pillow apenas na etapa de autoria. Ele orienta a matriz pelo EXIF, converte perfis incorporados para sRGB, redimensiona sem esticar e valida o resultado. Para papel, gera um WebP quadrado e neutro com emendas suavizadas. Para máscaras, aceita um atlas montado ou arquivos individuais em ordem de leitura e extrai alfa, luminosidade clara ou luminosidade escura. Em vincos, passar as duas máscaras já separadas e alinhadas para cada linha. Inspecionar visualmente a separação, a repetição e as margens para aprovar o derivado.

Exemplo de uso interno com alfas autorais já preparados.

```powershell
python scripts/prepare-hybrid-asset.py corners .\staging\cantos-assimetricos.png .\master\canto-a.png .\master\canto-b.png .\master\canto-c.png .\master\canto-d.png
```

A ferramenta de preparação fica fora do runtime. Os arquivos oriundos da sessão de edição do usuário não passam por ela.

O [candidato de referência](HYBRID_CALIBRATION.md) acrescenta um cubo autoral de 33³. As texturas e máscaras existentes servem a ambos os Hybrids autorais. O registro de calibração contém o orçamento do build experimental atualizado.
