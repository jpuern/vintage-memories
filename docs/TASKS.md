# Backlog

Os seis filtros e o escopo funcional e visual do MVP estão aprovados para a 1.0.0. As prioridades da tabela abaixo são históricas. As lacunas de validação física ficam no backlog após a release.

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


## Backlog após a 1.0.0

P1 tem prioridade na próxima rodada de manutenção. P2 depende de evidências de uso e capacidade. P3 exige decisão de escopo. O escopo do MVP foi aprovado pelo responsável após a avaliação inicial no Galaxy S23. A matriz da VM-08 e a revisão com tecnologias assistivas da VM-09 seguem como trabalho pós-release.

| Prioridade | Categoria | Trabalho futuro | Evidência de conclusão |
| --- | --- | --- | --- |
| P1 | Correções e compatibilidade | Verificar recuperação de cache, retomada, exportação e compartilhamento em Android e iOS físicos. Priorizar correções que forem reproduzidas. | Matriz com aparelho, navegador, versão e roteiro reproduzível. |
| P1 | Experiência e acessibilidade | Validar TalkBack, VoiceOver, teclado e estados dinâmicos. Avaliar indicação de rolagem da galeria em telas estreitas. | Inspeção manual com tecnologias assistivas e regressão automatizada dos pontos corrigidos. |
| P1 | Desempenho | Medir importação, zoom e exportação de 12 MP e 24 MP em aparelhos físicos. Revisar os limites com base nos dados, incluindo cenários acima do limite atual. | Tempos, memória quando mensurável, taxa de falhas e recuperação documentados. |
| P2 | Melhorias dos filtros existentes | Avaliar compressão seletiva de cores saturadas, sombras de fotos escuras e variação determinística do envelhecimento. | Comparação visual aprovada previamente pelo responsável. |
| P3 | Novos filtros | Avaliar novos estilos somente após definir a necessidade e aprovar referências. | Escopo e critérios de avaliação aprovados. |
| P3 | Funcionalidades | Avaliar HEIC, lote, presets personalizados, ajustes por efeito e empacotamento Android. | Custo de manutenção conhecido e proposta aprovada separadamente. |
