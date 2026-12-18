# Decisões e riscos

As decisões D01 a D08 foram aprovadas na fundação documental. D09 a D12 detalham a Foundation aprovada. D13 a D15 registram a VM-02 e D16 a D18 registram a VM-03 aprovada funcionalmente. D19 a D21 registram a exportação da VM-04.

| ID | Decisão | Justificativa e consequência |
| --- | --- | --- |
| D01 | TypeScript, Vite e DOM com HTML/CSS. | A edição usa uma tela e poucos estados. Menos dependências em produção e recursos previsíveis para o cache offline. |
| D02 | Canvas 2D com núcleo compartilhado, prévia reduzida e Worker quando suportado. | Mantém o código de efeitos no mesmo lugar e evita ocupar o thread da interface no caminho principal. O fallback usa fatias cooperativas. WebGL só após medição. |
| D03 | JPEG, PNG e WebP estáticos na entrada e JPEG ou PNG na saída. | Um conjunto de codecs nativos verificável cobre o fluxo inicial. A saída preserva as dimensões orientadas, aceita alfa em PNG e recodifica os pixels. |
| D04 | Moldura Polaroid inscrita na tela de saída. | Resolve o conflito entre moldura externa e contrato de dimensões. A imagem é redimensionada proporcionalmente dentro da moldura, preservando a composição. |
| D05 | LocalStorage somente para o ID do estilo, com fallback seguro. | Um valor pequeno dispensa IndexedDB. Fotos e metadados de trabalho ficam restritos à sessão de edição. |
| D06 | Cache versionado dos recursos empacotados, com confirmação de prontidão. | A edição offline depende do cache completo e do controle da sessão pelo service worker. A configuração de instalação depende da superfície do navegador. |
| D07 | Limites de entrada de 64 MiB e 24 MP. A VM-04 define o JPEG a 95% em D19. | Pontos de partida que serão aferidos no ambiente móvel. 12 MP é a meta de validação funcional, com recuperação para limites inferiores de capacidade do navegador. |
| D08 | Suíte unitária com ferramentas do Node e Playwright para navegador. | Cobre a lógica pura com pouca infraestrutura e usa decodificadores, Canvas e armazenamento reais para validar integração e E2E. |

| D09 | Vite 8.4.4, TypeScript 5.9.3, tipos Node 22.20.8, Biome 2.6.11 e Playwright Test 1.66.0. | Vite serve e empacota. TypeScript e os tipos do Node verificam código e testes. Biome reúne lint e formatação. Playwright executa E2E em navegador real. Todas são dependências de desenvolvimento fixadas no lockfile. |
| D10 | Seeds estáveis por fonte com amostragem por coordenadas normalizadas globais. | Faixas, redimensionamento e execução fora de ordem preservam o mesmo campo procedural. O refinamento visual valida a consistência entre tamanhos. |
| D11 | Recodificar a partir dos pixels e descartar metadados sensíveis de origem. | Reduz o risco de divulgar localização e dados pessoais. O exportador terá testes para JPEG e PNG com fixtures contendo metadados. |
| D12 | Resolver o acesso ao npm com permissão de rede do ambiente gerenciado. | DNS foi negado no sandbox. A consulta autorizada fora dele recebeu `PONG`, com `strict-ssl=true` e sem alterar DNS, proxy ou TLS. A instalação usou HTTPS e scripts de ciclo de vida desativados. |

| D13 | Validar formato real, estrutura e limites em janelas de leitura do Blob. | Evita carregar o arquivo inteiro em uma cópia JavaScript e permite interromper a leitura. A validação cobre JPEG progressivo, PNG com CRC e WebP VP8/VP8L, com o decoder nativo verificando a carga comprimida. |
| D14 | Retirar o EXIF da cópia de decodificação e aplicar uma única transformação no Canvas. | Rotação e espelhamento ficam consistentes nos caminhos de bitmap e imagem. Os bytes da fonte retida em memória permanecem intactos. |
| D15 | Usar API nativa assíncrona, prévia reduzida e uma decodificação ativa com fila de uma posição. | Evita decodificações simultâneas na troca rápida. O Canvas só recebe a prévia. A VM-02 dispensa um Worker adicional; CPU e memória do futuro motor serão avaliados quando houver trabalho por pixel. |

| D16 | Compilar efeitos ordenados em um pipeline RGBA independente do DOM. | Os efeitos operam na mesma posição da foto e preservam o alfa. Faixas mantêm coordenadas globais para a futura exportação. |
| D17 | Armazenar a prévia original e o efeito completo no Worker. | A primeira aplicação calcula texturas e gradação. Ajustes interpolam os buffers prontos, sem decodificar a foto ou gerar novas marcas. O fallback usa o mesmo pipeline em faixas cooperativas. |
| D18 | Vintage Classic v1 com padrão em 85% e efeitos físicos contidos. | A referência orientou o âmbar, os realces de papel e a periferia desgastada. O balanço de cor e a intensidade das marcas aguardam a revisão visual do produto. |

| D19 | JPEG 95% por padrão e PNG selecionável. | Compor transparências sobre branco depois do filtro em JPEG. Preservar o alfa em PNG. Recodificar sem metadados da origem. |
| D20 | Worker dedicado, um Canvas integral e faixas de processamento. | Fecha o bitmap antes de filtrar e mantém pequenos buffers RGBA temporários. O fallback inclui pausas cooperativas e as falhas após início do Worker não disparam outra alocação integral. |
| D21 | Snapshot de exportação, cancelamento por troca ou remoção e download por Blob. | A intensidade e o formato permanecem estáveis no pedido. Terminar o Worker e bloquear cliques concorrentes evita salvar uma foto obsoleta. A nova URL permanece disponível brevemente para download manual. |

## Infraestrutura do Vintage Classic Hybrid

- Usar cubos RGB16 sRGB autorais, validados pelo tamanho exato do binário. A interface usa 33³ tetraédrica inicialmente. Manter as duas resoluções e interpolações disponíveis para comparação.
- Amostrar planos de papel e máscaras em coordenadas do lado menor, com níveis pré-filtrados para papel e isolamento das células do atlas. Preservar alfa e o mesmo contrato no pipeline de prévia e exportação.
- Distribuir o pacote sintético versionado no mesmo domínio e preparar o cache offline de produção como unidade. A instalação completa de PWA e a validação móvel permanecem previstas para a fase correspondente.

## Refinamento experimental do Vintage Classic

- Manter o v1 como opção padrão com o mesmo identificador, parâmetros e seed. As três variantes são experimentais e compartilham a família procedural v2.
- Aplicar split toning por luminância e cromaticidade, fibras em escalas mais finas e desgaste em segmentos retos com cantos assimétricos. Eles são efeitos novos, separados dos usados pelo v1.
- Enviar a configuração escolhida ao mesmo Worker de prévia e exportação. Reutilizar a foto decodificada e manter só a renderização completa da variante corrente no cache de prévia.

## Riscos e oportunidades

| Risco ou oportunidade | Impacto | Tratamento |
| --- | --- | --- |
| Decodificação e Canvas de alta resolução | Um buffer RGBA de 24 MP ocupa cerca de 96 MB antes das demais alocações. O limite real varia entre aparelhos. | Validar cabeçalho antes da alocação, usar prévia pequena e faixas, manter uma exportação por vez e definir limites finais a partir dos testes. |
| Suporte a OffscreenCanvas e codificação | A capacidade pode variar entre navegador, worker e encoder. | Detectar o caminho completo, manter fallback testado e validar o MIME do resultado antes de nomear o arquivo. |
| EXIF, transparência e cor | Navegadores podem interpretar perfis de cor e recuperar fluxos comprimidos danificados de modos diferentes. | Verificar os pixels das oito orientações, o alfa e as dimensões em navegadores reais. Usar os codecs e gerenciamento de cor do navegador; a inspeção estrutural não substitui o decoder. |
| HEIC e fotos animadas | Arquivos comuns em alguns aparelhos podem ficar fora do conjunto inicial. | Usar mensagens específicas e avaliar arquivos reais antes de assumir custo de codecs adicionais. |
| Quota, eliminação de cache ou atualização interrompida | A primeira visita incompleta ou o cache removido impedem reabertura offline. | Exibir estado de prontidão real, testar novo acesso depois de limpar cache e preservar a versão ativa durante atualizações incompletas. |
| Regressões de aparência | Marcas fortes podem cobrir detalhes de rosto ou divergir entre prévia e saída. | Calibrar com retratos e paisagens autorizados. Usar ruído e geometria determinísticos, limitar opacidades e revisar a exportação redimensionada. |
| Acesso ao registro npm e binários de teste | O DNS do sandbox retornou acesso negado, apresentado pelo npm como `ENOTFOUND`. A rede autorizada permitiu instalar as dependências. | Manter o registro oficial e TLS ativo. Para E2E nesta máquina, usar o Chrome instalado. Verificar disponibilidade de binários ou caches ao ampliar a matriz. |
| Decodificação nativa em andamento | `createImageBitmap` pode alocar pixels na resolução integral durante o decode e não oferece cancelamento em curso. A foto mais recente pode aguardar esse trabalho. | Manter só uma decodificação ativa, cancelar inspeções antigas e fechar o resultado descartado. Medir dispositivos móveis antes de revisar os limites. |
| Texturas em escalas diferentes | Grão e marcas muito finas podem ser amostrados de forma diferente ao redimensionar. | Preservar a seed e o campo normalizado. Atenuar grão fino e integrar cobertura de marcas conforme a resolução. Comparar a exportação redimensionada com a prévia. A avaliação estética final depende das amostras de resolução integral. |
| Disponibilidade de aparelhos físicos | Emulação não valida limites de memória, instalação ou destino de arquivo reais. | Definir os aparelhos de referência na Fase 4 e registrar a cobertura física antes de encerrar o MVP. |

## Referências técnicas

- [Vite e requisitos de Node.js](https://vite.dev/guide/)
- [OffscreenCanvas e uso em worker](https://developer.mozilla.org/en-US/docs/Web/API/OffscreenCanvas)
- [Requisitos de instalação de PWAs](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable)
- [Emulação no Playwright](https://playwright.dev/docs/emulation)

## Integração do pacote autoral Hybrid v1

- Versionar os cinco derivados em `vintage-hybrid-authored-v1` e preservar os PNG de origem fora do repositório. O [inventário autoral](HYBRID_AUTHORED_V1.md) registra identificação, autorização de integração, transformações e limites.
- Compartilhar os cubos entre os pacotes para comparar as superfícies com a mesma gradação. Manter seed, modos de mesclagem e opacidades comuns. Recuperar a prévia já preparada ao ajustar a intensidade e liberar os planos autorais ao final da preparação.
- Registrar o orçamento por pacote e também o total do cache offline. Manter os dois conjuntos no build de avaliação e deixar a decisão sobre o conjunto distribuído para depois da revisão visual.

## Calibração estética e rastreabilidade da exportação

- Preservar a LUT baseline e usar um segundo cubo sRGB com resposta de impressão por faixa tonal, com apenas uma LUT ativa por composição. Reutilizar os recursos autorais de superfície e ajustar ganho, opacidade e escala no motor comum.
- Manter Calibration Lab como opção experimental de sessão. Usar identidade canônica dos ajustes para invalidar a prévia preparada e gerar um identificador determinístico para JSON e foto.
- Capturar configuração, intensidade e formato no início da exportação. Gerar o nome a partir do mesmo snapshot, inclusive se o usuário editar enquanto o Worker processa a foto.

## Acabamento experimental do Vintage Classic

- Preservar a cadeia principal do Hybrid Reference Candidate e aplicar a margem e a abrasão localizada no mesmo acervo de máscaras. Compor os vincos antes da margem para integrar a impressão e o papel exposto.
- Usar perfil explícito no JSON v2 do Final Candidate para manter as calibrações v1 reproduzíveis. Os dois candidatos permanecem disponíveis. A aprovação visual antecede a VM-05. [Parâmetros e fontes de avaliação](VINTAGE_FINAL_CANDIDATE.md)

## Consolidação e catálogo

- Promover a cadeia de efeitos, os recursos e a família de seed do Final Candidate integralmente. Usar a identidade `vintage-classic` e a intensidade inicial de 100%. Manter a versão anterior com identidade `vintage-classic-v1` e sua seed histórica.
- Abrir as ferramentas de regressão e calibração pelo parâmetro `?dev=1`. O mesmo build pode ser avaliado offline com as variantes do laboratório.
- Reutilizar gradação por faixas e curvas para os novos filmes. Compor a moldura da Polaroid na mesma resolução de saída e manter a área interna com alfa. [Decisões e parâmetros de cada filtro](PRESET_CATALOG.md)

## Refinamento dos filmes complementares

- Restringir a resposta cromática opcional às revisões de Kodak 1970, Retro 1990 e Cinematic Vintage. Reusar a gradação por faixa e as curvas do motor. Manter variantes v1 acessíveis em `?dev=1`, com as mesmas operações e famílias de seed.
- Separar a saturação-base da resposta por luminância e croma. Proteger cores quentes moderadas mediante uma regra RGB local. Manter o acabamento dos três filtros aprovados. [Parâmetros e avaliação](PRESET_CATALOG.md)

## Interface definitiva

- Separar abertura e editor numa única página, com tema escuro, tipografia de sistema, marca local e fotografia em destaque. Reservar a barra inferior do celular para formato e salvamento.
- Criar miniaturas de até 160 px após a primeira prévia. Reaproveitar uma prévia pronta no padrão quando disponível. Processar as demais imagens pequenas em série com o mesmo Worker e descartar o trabalho ao trocar de foto. Os canvases da galeria são o cache de sessão.
- Memorizar exclusivamente o ID do último filtro oficial. O modo de desenvolvimento continua explícito por URL e as escolhas experimentais não são persistidas.
- Mostrar a prontidão offline após o Worker ativo confirmar a versão integral em cache. A capacidade de instalação permanece uma etapa própria. [Design e interação](DESIGN.md)

## Instalação e atualização da PWA

- Usar o manifesto com identidade por base do build, ícones locais e orientação livre.
- Preparar os essenciais por versão com integridade SHA-256 e carregar os recursos experimentais em cache opcional.
- Adotar a espera nativa do Service Worker. O aviso orienta fechar todas as janelas após salvar, preservando edição e exportação.
- Compartilhar arquivos mediante gesto explícito e verificação de suporte do navegador. [Contrato e implantação](PWA.md)

## Publicação pelo GitHub Pages

- Implantar pela branch `main` com execução manual disponível nessa mesma branch. A validação e a publicação têm permissões independentes. O workflow promove o próprio artefato usado na suíte E2E.
- Manter o desenvolvimento na raiz. O artefato de produção usa a base estável `/vintage-memories/` para os endereços da aplicação e do cache. A reversão usa um novo commit na mesma base para preservar a identidade da instalação.
- A primeira publicação foi autorizada em repositório público na conta pessoal jpuern, com redistribuição dos cinco recursos derivados. A branch publicada usa e-mail de autoria e de committer GitHub noreply. [Guia de publicação](PWA.md)

## Visualizador ampliado

- Usar o diálogo nativo para isolar gestos e foco. O enquadramento CSS é partilhado pela foto original e editada. A prévia principal conserva suas interações e os controles de edição.
- Manter o limite original de 1280 px na prévia do editor. Escalar a qualidade uma vez por abertura somente quando necessário, com limite de 2048 px e 2 MP e descarte ao sair. Preservar a prévia inicial se o dispositivo não puder atender ao pedido de mais detalhe.
