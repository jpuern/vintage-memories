# Decisões e riscos

As decisões a seguir sustentam o planejamento inicial. O início da implementação depende da aprovação da fundação.

| ID | Decisão | Justificativa e consequência |
| --- | --- | --- |
| D01 | TypeScript, Vite e DOM com HTML/CSS. | A edição usa uma tela e poucos estados. Menos dependências em produção e recursos previsíveis para o cache offline. |
| D02 | Canvas 2D com núcleo compartilhado, prévia reduzida e Worker quando suportado. | Mantém o código de efeitos no mesmo lugar e evita ocupar o thread da interface no caminho principal. O fallback usa fatias cooperativas. WebGL só após medição. |
| D03 | JPEG, PNG e WebP estáticos na entrada e JPEG ou PNG na saída. | Um conjunto de codecs nativos verificável cobre o fluxo inicial. A saída preserva as dimensões orientadas, aceita alfa em PNG e recodifica os pixels. |
| D04 | Moldura Polaroid inscrita na tela de saída. | Resolve o conflito entre moldura externa e contrato de dimensões. A imagem é redimensionada proporcionalmente dentro da moldura, preservando a composição. |
| D05 | LocalStorage somente para o ID do estilo, com fallback seguro. | Um valor pequeno dispensa IndexedDB. Fotos e metadados de trabalho ficam restritos à sessão de edição. |
| D06 | Cache versionado dos recursos empacotados, com confirmação de prontidão. | A edição offline depende do cache completo e do controle da sessão pelo service worker. A configuração de instalação depende da superfície do navegador. |
| D07 | JPEG com qualidade inicial 0,92 e limites de entrada de 64 MiB e 24 MP. | Pontos de partida que serão aferidos no ambiente móvel. 12 MP é a meta de validação funcional, com recuperação para limites inferiores de capacidade do navegador. |
| D08 | Suíte unitária com ferramentas do Node e Playwright para navegador. | Cobre a lógica pura com pouca infraestrutura e usa decodificadores, Canvas e armazenamento reais para validar integração e E2E. |

## Riscos e oportunidades

| Risco ou oportunidade | Impacto | Tratamento |
| --- | --- | --- |
| Decodificação e Canvas de alta resolução | Um buffer RGBA de 24 MP ocupa cerca de 96 MB antes das demais alocações. O limite real varia entre aparelhos. | Validar cabeçalho antes da alocação, usar prévia pequena e faixas, manter uma exportação por vez e definir limites finais a partir dos testes. |
| Suporte a OffscreenCanvas e codificação | A capacidade pode variar entre navegador, worker e encoder. | Detectar o caminho completo, manter fallback testado e validar o MIME do resultado antes de nomear o arquivo. |
| EXIF, transparência e cor | Rotação duplicada, aparência variável ou alfa perdido compromete a expectativa de preservação. | Normalizar uma vez, testar espelhamento e alfa e definir comparação visual com tolerância. Registrar suporte a perfis de cor e metadados durante a implementação. |
| HEIC e fotos animadas | Arquivos comuns em alguns aparelhos podem ficar fora do conjunto inicial. | Usar mensagens específicas e avaliar arquivos reais antes de assumir custo de codecs adicionais. |
| Quota, eliminação de cache ou atualização interrompida | A primeira visita incompleta ou o cache removido impedem reabertura offline. | Exibir estado de prontidão real, testar novo acesso depois de limpar cache e preservar a versão ativa durante atualizações incompletas. |
| Regressões de aparência | Marcas fortes podem cobrir detalhes de rosto ou divergir entre prévia e saída. | Calibrar com retratos e paisagens autorizados. Usar ruído e geometria determinísticos, limitar opacidades e revisar a exportação redimensionada. |
| Acesso ao registro npm e binários de teste | A verificação local do registro falhou com `ENOTFOUND`. A disponibilidade de instalação ainda precisa ser validada. | Verificar registro e caches no bootstrap. Registrar qualquer limitação de rede ou instalação antes de afirmar que o build ou a matriz de testes passou. |
| Disponibilidade de aparelhos físicos | Emulação não valida limites de memória, instalação ou destino de arquivo reais. | Definir os aparelhos de referência na Fase 4 e registrar a cobertura física antes de encerrar o MVP. |

## Referências técnicas

- [Vite e requisitos de Node.js](https://vite.dev/guide/)
- [OffscreenCanvas e uso em worker](https://developer.mozilla.org/en-US/docs/Web/API/OffscreenCanvas)
- [Requisitos de instalação de PWAs](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable)
- [Emulação no Playwright](https://playwright.dev/docs/emulation)
