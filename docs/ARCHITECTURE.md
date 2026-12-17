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

## Organização proposta

| Módulo | Responsabilidade |
| --- | --- |
| `src/editor/` | Estado da tela, controles, importação, comparação, feedback e pedido de salvamento. |
| `src/image/` | Validação de formatos e dimensões, orientação, ciclo de vida de imagens e codificação. |
| `src/engine/` | Presets declarativos, operações testáveis sobre pixels e renderização compartilhada entre prévia e exportação. |
| `src/worker/` | Processar fora da UI, receber opções e devolver resultados ou erros associados a cada pedido. |
| `src/pwa/` e `public/` | Registro do service worker, shell offline, manifesto e ícones. |
| `tests/` | Fixtures, testes de unidade, integração, E2E e medições. |

Organize os arquivos dentro desses limites conforme surgirem responsabilidades concretas. Adie abstrações genéricas e plugins de build até existir necessidade.

## Fluxo de imagem e concorrência

1. Verificar o tamanho do arquivo e reconhecer assinaturas. Ler dimensões nos cabeçalhos de JPEG, PNG e WebP antes da decodificação integral. Tratar truncamento, dimensões inválidas e animação com fixtures. Quando possível, validar a orientação contra o resultado do decoder e aplicá-la em um único ponto.
2. Manter o `File` original na sessão. Decodificar com APIs do navegador e gerar prévia com lado maior de até 1280 px, preservando proporção e evitando ampliação. Guardar a prévia original e a última editada para a comparação imediata.
3. Compartilhar funções de renderização e coordenadas normalizadas. Usar Web Worker com OffscreenCanvas 2D quando o caminho completo estiver disponível. Usar Canvas 2D no thread principal, com processamento cooperativo em fatias e os mesmos efeitos, quando esse caminho falhar. [OffscreenCanvas](https://developer.mozilla.org/en-US/docs/Web/API/OffscreenCanvas)
4. Combinar eventos rápidos do controle de intensidade, limitar trabalho simultâneo e descartar respostas de revisões antigas. Ao trocar de foto, liberar referências anteriores. A exportação usa um snapshot com foto, estilo e intensidade do instante em que foi iniciada. Permitir uma exportação de cada vez.
5. Na exportação, renderizar nas dimensões orientadas, limitar os buffers temporários com faixas de pixels e liberar bitmaps, canvases e URLs de objeto quando o consumidor terminar. Validar o MIME do blob e mapear falhas de decodificação, contexto ou encoder a mensagens recuperáveis. O canvas de saída e a decodificação ainda podem exigir memória proporcional à resolução total. [Codificação com OffscreenCanvas](https://developer.mozilla.org/en-US/docs/Web/API/OffscreenCanvas/convertToBlob)

## Persistência e PWA

- Usar uma chave versionada no LocalStorage para o estilo. Tratar indisponibilidade, valor malformado e ID desconhecido. Nenhuma foto, miniatura ou histórico de importação é gravado.
- Registrar o service worker no build de produção, em HTTPS ou localhost. Gerar no build uma lista versionada dos recursos estáticos obrigatórios, incluindo o worker de imagem, seus chunks, CSS, ícones e o manifesto.
- Precarregar o conjunto de recursos como unidade. Se faltar um arquivo obrigatório, a nova versão não é ativada. Atualizar o shell de forma consistente, evitando misturar arquivos de builds e evitando recarregar uma edição em andamento.
- Responder navegações dentro do escopo com o shell precacheado quando offline. Restringir o cache aos recursos empacotados do aplicativo. Informar disponibilidade offline somente após a confirmação de que o service worker ativo controla a página e preparou o cache. [Contextos seguros](https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Secure_Contexts)
