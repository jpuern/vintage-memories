# Arquitetura

## Visão geral

Aplicação estática TypeScript com Vite, HTML, CSS e Canvas 2D. Módulos ES e APIs nativas atendem ao MVP. WebGL depende de um gargalo demonstrado por medições. O projeto usa fontes do sistema e empacota os próprios recursos para evitar requisições de terceiros.

```text
Seletor de arquivo → Validação → Decodificação e orientação
                                      ↓
                              Fonte da sessão
                              ↙              ↘
                      Prévia reduzida     Exportação original
                              ↘              ↙
                            Motor Canvas 2D
```

## Organização por fase

| Módulo | Responsabilidade |
| --- | --- |
| `src/editor/` | Estado da tela, controles, importação, comparação, feedback e pedido de salvamento. |
| `src/image/` | Validação de formatos e dimensões, orientação, ciclo de vida de imagens e codificação. |
| `src/engine/` | Presets declarativos, operações testáveis sobre pixels e renderização compartilhada entre prévia e exportação. |
| `src/worker/` | Processar fora da UI, receber opções e devolver resultados ou erros associados a cada pedido. |
| `src/pwa/` e `public/` | Registro do service worker, shell offline, manifesto e ícones. |
| `tests/` | Fixtures, testes de unidade, integração, E2E e medições. |

A VM-02 separa a leitura estrutural em `src/image/inspect-photo.ts` e `src/image/formats/`, a orientação em `src/image/exif.ts` e a decodificação e o Canvas em `src/image/preview.ts`. O editor mantém os controles e o estado da seleção. Na VM-03, `src/engine/` contém o contrato declarativo, as operações RGB, o pipeline por faixas e o preset Vintage Classic. `src/worker/vintage.worker.ts` executa o núcleo sem acessar DOM. `src/image/vintage-renderer.ts` faz a ponte para Canvas e `src/editor/vintage-controls.ts` controla a comparação, revisão e fila de intensidade.

## Fluxo de imagem e concorrência

1. Verificar o limite de bytes e reconhecer JPEG, PNG e WebP estáticos pela assinatura. Ler janelas de até 128 KiB no caminho comum, validar as dimensões antes do decoder, percorrer segmentos JPEG até o fim da imagem, conferir CRC dos chunks PNG e validar o contêiner WebP. A leitura de metadados EXIF usa somente a tabela de orientação dentro do segmento. APNG e WebP animados são interrompidos na inspeção. [Especificação PNG](https://www.w3.org/TR/png-3/) · [Contêiner WebP](https://developers.google.com/speed/webp/docs/riff_container)
2. Manter o `File` original em memória. Montar um blob de decodificação sem EXIF por fatias do arquivo quando necessário. Isso deixa a transformação EXIF sob responsabilidade de um único desenho no Canvas, inclusive nos casos espelhados. Pedir a `createImageBitmap` uma prévia de até 1280 px no lado maior. Usar `Image.decode()` se a API de bitmap ou o overload de redimensionamento estiver indisponível. Fechar o bitmap ou revogar a URL local após desenhar. Preservar a proporção e evitar ampliação. [createImageBitmap](https://developer.mozilla.org/en-US/docs/Web/API/Window/createImageBitmap)
3. Na VM-03, o Canvas original permanece na interface. Ler seus pixels uma vez e transferir o buffer ao Web Worker, que calcula o efeito completo e reutiliza o resultado para misturar intensidades. Entregar apenas o buffer resultante de cada pedido. A interface escreve no Canvas 2D processado e mantém a fonte para comparação. Quando o Worker está indisponível ou falha, executar as mesmas operações por faixas com pausas cooperativas. Usar o centro do pixel na imagem inteira e o quadro orientado como referência para posição das marcas.
4. A importação tem uma decodificação ativa e uma seleção pendente que pode ser substituída. Interromper a leitura quando houver troca ou remoção. Aguardar a decodificação nativa não cancelável antes de iniciar a próxima e liberar qualquer resultado supersedido. Manter a foto anterior até a nova prévia ficar pronta; em erro, a edição anterior permanece disponível. Na edição, agrupar ajustes por quadro de animação, manter só um pedido em execução por foto e deixar apenas a intensidade mais recente pendente. Ignorar revisões antigas e terminar o Worker ao aceitar outra foto ou remover a seleção. A exportação usa um snapshot da fonte, seed, intensidade e formato. Permitir uma exportação de cada vez; uma troca ou remoção cancela a tarefa e descarta resultados pendentes.
5. `src/image/export-photo.ts` inicia um Worker dedicado que decodifica o Blob original na resolução integral, desenha a orientação EXIF com a mesma função da prévia e libera o bitmap antes de processar. `src/image/export-pixels.ts` reutiliza o preset e processa em faixas com coordenadas globais, lendo e escrevendo no mesmo canvas. A faixa do Worker comporta até 262.144 pixels, salvo quando uma linha inteira excede esse valor. Os dois buffers RGBA de faixa somam até 2 MiB nesse caminho, além do canvas e da memória nativa do decoder e do encoder. O fallback no thread principal usa bandas menores e pausas cooperativas. [Codificação com OffscreenCanvas](https://developer.mozilla.org/en-US/docs/Web/API/OffscreenCanvas/convertToBlob)

## Privacidade e exportação

Usar o arquivo selecionado apenas no processamento local, sem requisições de upload ou integrações de analytics e telemetria. Manter arquivos, bitmaps e blobs de trabalho em memória e revogar URLs locais quando consumidas. O aplicativo cria uma nova imagem mediante ação explícita de salvamento. A recodificação a partir de pixels descarta segmentos EXIF, GPS, XMP, IPTC e miniaturas de origem. Verificar o tipo retornado pelo encoder antes de nomear o arquivo. O editor oferece download nativo por um link de Blob e mantém uma recuperação explícita por até 60 segundos, revogando o endereço ao trocar ou remover a foto ou iniciar outro salvamento. [Downloads com links nativos](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/a)

## Persistência e PWA

O laboratório híbrido acrescenta recursos estáticos versionados, LUT e máscaras ao compilador comum. Cada Worker carrega os planos exigidos, reutiliza-os na sessão e libera-os quando termina. O fallback usa as mesmas operações. A geração de produção já inclui cache versionado do shell e dos recursos híbridos; a instalação faz parte da versão estável e a matriz física de compatibilidade segue em validação. [Contrato dos recursos](HYBRID_ASSETS.md)

- Usar uma chave versionada no LocalStorage para o estilo. Tratar indisponibilidade, valor malformado e ID desconhecido. Nenhuma foto, miniatura ou histórico de importação é gravado.
- Gerar `version.json` a partir da versão do pacote. Incluí-lo no conjunto de arquivos verificados para que a versão semântica também identifique o shell em cache.
- Registrar o service worker no build de produção, em HTTPS ou localhost. Gerar no build uma lista versionada dos recursos estáticos obrigatórios, incluindo o worker de imagem, seus chunks, CSS, ícones e o manifesto.
- Precarregar o conjunto de recursos como unidade. Na primeira instalação, recriar o registro do worker quando o navegador tiver descartado uma tentativa incompleta. Se faltar um arquivo obrigatório, a nova versão não é ativada. Atualizar o shell de forma consistente, evitando misturar arquivos de builds e evitando recarregar uma edição em andamento.
- Responder navegações dentro do escopo com o shell precacheado quando offline. Restringir o cache aos recursos empacotados do aplicativo. Informar disponibilidade offline somente após a confirmação de que o service worker ativo controla a página e preparou o cache. [Contextos seguros](https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Secure_Contexts)

## Catálogo e moldura instantânea

O catálogo oficial e as variantes usam o motor e os Workers existentes. A Polaroid compõe a moldura depois do filtro, usando o mesmo cálculo de enquadramento na prévia e na exportação. A foto inteira é reduzida uniformemente dentro da resolução orientada. O PNG conserva transparência na área da foto e o JPEG compõe o fundo branco na saída.

## Galeria de filtros

A prévia principal e a exportação mantêm seus caminhos existentes. Após a primeira prévia pronta, a galeria reduz a foto já orientada para até 160 px e agenda renderizações em série. A resolução integral e o arquivo fonte continuam fora desse processamento. O renderer recebe uma origem reduzida e mantém as mesmas coordenadas normalizadas e seed. Os seis canvases retêm os resultados até a foto ser substituída ou removida.

## Visualizador ampliado

O diálogo reutiliza os canvases original e editado e aplica o enquadramento com transformações CSS. A foto só ganha novos buffers quando o zoom e a densidade de tela superam a resolução da prévia existente. A tarefa tem debounce, acontece até uma vez por abertura e limita o quadro de detalhe a 2048 px no lado maior e 2 MP. O renderer reaproveita a orientação, o preset, a intensidade e a seed com um Worker descartável. Sem suporte ao redimensionamento pelo decoder, a prévia inicial continua disponível.

A dupla final de até 2 MP mantém no máximo cerca de 15,3 MiB de pixels RGBA. O pico transitório também inclui os buffers do Worker, o decoder nativo e o cache normal da edição. O fechamento aborta a tarefa, devolve os canvases do editor e zera os canvases adicionais. A decodificação nativa em andamento termina antes de admitir outra solicitação de detalhe. A exportação não recebe o estado de zoom.
