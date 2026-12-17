# Backlog

P0 bloqueia o MVP. P1 precisa ser concluída para o acabamento ou a revisão de qualidade do MVP. Todas as tarefas de implementação aguardam a aprovação da fundação. Dependências indicam os pré-requisitos mínimos.

| ID | Fase / prioridade | Entrega | Aceitação |
| --- | --- | --- | --- |
| VM-01 | 1 / P0 | Configurar TypeScript, Vite e automação de testes. | Instalação reproduzível com lockfile, build, checagem de tipos e teste de fumaça validados. Comandos registrados no README. |
| VM-02 | 2 / P0 | Importar uma imagem, validar cabeçalho e normalizar a orientação. Depende de VM-01. | JPEG, PNG e WebP estáticos válidos abrem. Corrupção, formatos fora do escopo e limites excedidos exibem mensagens recuperáveis. EXIF 6 e 8 e orientações espelhadas são validadas com fixtures. |
| VM-03 | 2 / P0 | Implementar motor modular e Vintage Classic com prévia. Depende de VM-02. | Estilo inicial é aplicado automaticamente. Intensidade 0 preserva os pixels da fonte decodificada. Renderizações idênticas usam a mesma semente. Mudanças rápidas exibem apenas o resultado mais recente. |
| VM-04 | 2 / P0 | Entregar comparação, intensidade e exportação. Depende de VM-03. | Toque e teclado operam a comparação sem deslocar a foto. A saída tem o MIME esperado e as dimensões orientadas exatas, com alfa preservado no PNG. Falha de codificação permite nova tentativa. |
| VM-05 | 3 / P0 | Implementar e revisar os cinco presets complementares. Depende de VM-03. | Os seis presets usam o mesmo motor, são visualmente distinguíveis e passam pela revisão com retratos autorizados. Polaroid preserva toda a composição e as dimensões da saída. |
| VM-06 | 3 / P0 | Persistir o estilo e concluir o fluxo em pt-BR. Depende de VM-04 e VM-05. | Último estilo válido é reaplicado. Armazenamento indisponível usa o estilo padrão. UI opera em uma tela, com teclado, leitor de tela e viewport de 320 CSS px. |
| VM-07 | 4 / P0 | Entregar manifesto, ícones e shell offline versionado. Depende de VM-06. | Browser compatível oferece instalação. O build pode ser reaberto offline e conclui nova importação, processamento e exportação. Atualizações não misturam builds nem interrompem edição em andamento. |
| VM-08 | 4 / P0 | Medir capacidade e robustez do processamento. Depende de VM-04 e VM-07. | Fotos de 12 MP são exportadas nas dimensões orientadas em Android e iOS da matriz. Os cenários de 24 e 48 MP têm resultado documentado. Os limites finais são registrados, e falhas de capacidade permitem recuperação. |
| VM-09 | 5 / P1 | Executar revisão final visual e de acessibilidade. Depende de VM-06 e VM-07. | Contraste, foco, estados de erro e leitura dos controles são registrados em desktop e mobile. A fotografia mantém destaque em retrato e paisagem. |
| VM-10 | 5 / P0 | Executar regressão ponta a ponta e finalizar documentação. Depende de VM-07, VM-08 e VM-09. | Resultados e lacunas constam no plano de testes. README explica executar, testar, instalar e usar offline. Preparação para publicação concluída no ambiente local. |

## Após o MVP

- Compartilhamento nativo e importação HEIC, conforme a matriz de dispositivos.
- Processamento em lote com orçamento de memória explícito.
- Presets personalizados e ajustes individuais de efeitos.
- Estudo de empacotamento Android.
