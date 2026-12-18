# Backlog

P0 bloqueia o MVP. P1 precisa ser concluída para o acabamento ou a revisão de qualidade do MVP. **Os seis filtros estão aprovados para o MVP.** VM-06 entregue e validada em desktop e emulação de telas móveis. VM-07 implementada. O Galaxy S23 passou pela avaliação inicial. A matriz física de capacidade e a avaliação do visualizador ampliado estão pendentes.

| ID | Fase / prioridade | Entrega | Aceitação |
| --- | --- | --- | --- |
| VM-01 | 1 / P0 | Configurar TypeScript, Vite, Biome e automação de testes. Entregar a tela inicial e a base de geometria e amostragem. | Instalação reproduzível com lockfile. Build, lint, checagem de tipos, suíte unitária e E2E da tela inicial validados. Comandos e ambiente registrados. |
| VM-02 | 2 / P0 | Importar, validar, decodificar e exibir a foto original. Depende de VM-01. | JPEG, PNG e WebP estáticos válidos abrem. Arquivos inválidos, animados e acima dos limites exibem mensagens recuperáveis. Confirmar as oito orientações EXIF pelos pixels de fixtures, preservar proporções e alfa, e validar troca rápida, remoção e fallback. Registrar desempenho desktop de 2, 8, 12 e 24 MP. |
| VM-03 | 2 / P0 | Implementar motor modular e Vintage Classic com prévia. Depende de VM-02. | Estilo inicial é aplicado automaticamente. Comparação e restauração do padrão funcionam. Intensidade 0 preserva a fonte e 100 aplica o efeito completo. Verificar alfa, determinismo, amostragem normalizada, mudanças rápidas e troca de foto. Registrar desempenho e obter avaliação visual do produto. |
| VM-04 | 2 / P0 | Entregar exportação JPEG/PNG em resolução original. Depende de VM-03. | JPEG a 95% por padrão, fundo branco para transparência em JPEG, alfa preservado no PNG. Validar dimensões, EXIF, ausência de GPS, intensidade, aparência, nome normalizado com variante, estágio, intensidade e ID de calibração quando aplicável, falhas, clique duplo e cancelamento. |
| VM-05 | 3 / P0 | Implementar e revisar os cinco presets complementares. Depende de VM-03. | Os seis presets usam o mesmo motor, são visualmente distinguíveis e passam pela revisão com retratos autorizados. Polaroid preserva toda a composição e as dimensões da saída. |
| VM-06 | 3 / P0 | Persistir o estilo e concluir o fluxo em pt-BR. Depende de VM-04 e VM-05. | Último estilo válido é reaplicado. Armazenamento indisponível usa o estilo padrão. UI opera em uma tela, com teclado, leitor de tela e viewport de 320 CSS px. |
| VM-07 | 4 / P0 | Entregar manifesto, ícones e shell offline versionado. Depende de VM-06. | Browser compatível oferece instalação. O build pode ser reaberto offline e conclui nova importação, processamento e exportação. Atualizações não misturam builds nem interrompem edição em andamento. |
| VM-08 | 4 / P0 | Medir capacidade e robustez do processamento. Depende de VM-04 e VM-07. | Fotos de 12 MP são exportadas nas dimensões orientadas em Android e iOS da matriz. Os cenários de 24 e 48 MP têm resultado documentado. Os limites configuráveis são revisados com as medições, e falhas de capacidade permitem recuperação. |
| VM-09 | 5 / P1 | Executar revisão final visual e de acessibilidade. Depende de VM-06 e VM-07. | Contraste, foco, estados de erro e leitura dos controles são registrados em desktop e mobile. A fotografia mantém destaque em retrato e paisagem. |
| VM-10 | 5 / P0 | Executar regressão ponta a ponta e finalizar documentação. Depende de VM-07, VM-08 e VM-09. | Resultados e lacunas constam no plano de testes. README explica executar, testar, instalar e usar offline. Preparação para publicação concluída no ambiente local. |
| VM-11 | 4 / P1 | Entregar o visualizador ampliado após a avaliação inicial no Galaxy S23. | Prévia maior no celular, enquadramento integral ao abrir, pinça, duplo toque, deslocamento, controles acessíveis e comparação estável. Prévia de detalhe sob demanda, exportação idêntica e funcionamento offline verificado. |

## Refinamentos estéticos para versões futuras

O [catálogo](PRESET_CATALOG.md) entrega os seis estilos aprovados. Ajustes estéticos adicionais, inclusive dos filmes complementares, ficam para ciclos futuros. Estes pontos de Vintage Classic seguem abertos.

- Compressão seletiva da saturação em cores originalmente muito intensas, sobretudo verdes, azuis e vermelhos.
- Tratamento das sombras em fotografias com pouca iluminação, com revisão da leitura dos detalhes.
- Maior diversidade determinística na distribuição das marcas físicas de envelhecimento.

## Após o MVP

- Compartilhamento nativo e importação HEIC, conforme a matriz de dispositivos.
- Processamento em lote com orçamento de memória explícito.
- Presets personalizados e ajustes individuais de efeitos.
- Estudo de empacotamento Android.

## Publicação e validação PWA

- Publicar o build validado da branch `main` por GitHub Actions. A auditoria, a autorização pública dos recursos e a correção do e-mail histórico foram concluídas.

- Executar o [roteiro do Galaxy S23 e iOS](PWA.md) no endereço HTTPS do GitHub Pages após a publicação.
- Incluir indicação visual de que a galeria de filtros pode ser deslizada horizontalmente em telas estreitas.
