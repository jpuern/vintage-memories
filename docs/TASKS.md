# Backlog

P0 bloqueia o MVP. P1 precisa ser concluída para o acabamento ou a revisão de qualidade do MVP. **VM-01 a VM-03 aprovadas funcionalmente. VM-04 tecnicamente aprovada.** A avaliação concluiu sem escolha definitiva. A arquitetura híbrida foi aprovada. A integração dos recursos autorais foi aprovada tecnicamente. O candidato de referência a 100% foi escolhido como base. O Final Candidate está disponível e aguarda avaliação estética. VM-05 permanece planejada para depois da avaliação estética do híbrido. Dependências indicam os pré-requisitos mínimos.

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

## Refinamento visual do Vintage Classic após a VM-04

A [arquitetura híbrida](VINTAGE_HYBRID_PROPOSAL.md) está aprovada. O laboratório inclui os [recursos autorais](HYBRID_AUTHORED_V1.md) e o pacote sintético. A próxima etapa é revisar as exportações do [Final Candidate](VINTAGE_FINAL_CANDIDATE.md) a 100% e decidir sobre o acabamento do Vintage Classic. O v1 e as três variantes seguem como referências de comparação.

A entrega experimental inclui o v1 e três variantes com comparação e exportação. A avaliação visual das quatro versões foi concluída sem aprovação. A próxima avaliação compara o Reference Candidate e o Final Candidate a 100%, com atenção à continuidade da margem, à integração dos vincos nos cantos e à iluminação dos meios-tons. [Parâmetros e diferenças](VINTAGE_EVALUATION.md)

- Reduzir a tendência amarelada ou esverdeada e explorar tonalidades mais quentes e âmbar.
- Refinar o contraste mantendo detalhes nas sombras e nos realces.
- Tornar a textura do papel mais orgânica, melhorar o desgaste de borda e refinar a aparência dos arranhões.
- Aproximar o resultado da impressão vintage de referência. Comparar amostras próprias autorizadas em resolução integral com a prévia e obter aprovação visual.

## Após o MVP

- Compartilhamento nativo e importação HEIC, conforme a matriz de dispositivos.
- Processamento em lote com orçamento de memória explícito.
- Presets personalizados e ajustes individuais de efeitos.
- Estudo de empacotamento Android.
