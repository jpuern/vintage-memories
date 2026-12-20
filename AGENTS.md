# Instruções para agentes

## Escopo e ordem de leitura

Estas instruções se aplicam a todo o repositório. Leia o README, o PRD, as decisões e as tarefas relacionadas antes de iniciar uma alteração. Consulte a arquitetura, o design, os filtros e o plano de testes conforme a área afetada.

A fase atual e seus marcos estão em [ROADMAP.md](docs/ROADMAP.md). Respeite os marcos de aprovação registrados. Tome decisões reversíveis de baixo risco e documente as relevantes. Solicite aprovação para mudanças substanciais de escopo, arquitetura ou custo e para publicação externa.

## Produto e arquitetura

- Preserve o fluxo de edição em uma tela, com a fotografia em destaque, interface mobile-first e textos voltados ao usuário em pt-BR.
- Mantenha o projeto estático e leve. Use TypeScript, Vite, HTML, CSS e APIs nativas. Justifique novas dependências e meça antes de introduzir WebGL ou alterar a estratégia de processamento.
- Processe fotos localmente, preserve a geometria das pessoas e dispense ferramentas de analytics e telemetria. É proibido enviar fotografias a serviços externos ou usá-las para reconstrução ou retoque com IA generativa. Persista apenas as preferências previstas no PRD. Descarte metadados sensíveis de origem na exportação.
- Preserve as dimensões orientadas, a proporção e a composição da foto exportada. Aplique molduras sem corte automático. Mantenha limites de arquivo e resolução configuráveis e trate falhas de decodificação, Canvas e codificação com mensagens recuperáveis.
- Preserve acessibilidade, privacidade, uso offline e navegação por teclado ao alterar o fluxo.
- Implemente estilos como configurações do motor comum. Mantenha IDs de presets estáveis, seeds determinísticas e coordenadas normalizadas compartilhadas pela prévia e pela exportação. Limite cópias e libere recursos ao terminar.

## Versões estáveis

- Preserve o catálogo aprovado e trate mudanças funcionais ou estéticas como escopo separado da manutenção de release. Mantenha o Calibration Lab disponível em modo de desenvolvimento.
- Atualize a versão de pacote, o lockfile e o histórico de versões juntos. Faça uma tag e uma GitHub Release apenas após autorizar a publicação, concluir o pipeline e conferir a versão publicada.
- Registre a procedência de novos recursos e a licença de componentes distribuídos. Adotar uma licença para o código do aplicativo exige autorização explícita.

## Entrega e verificação

- Verifique ferramentas, versões e disponibilidade da rede antes de instalar. Use apenas as dependências necessárias e versione o lockfile quando o projeto for inicializado.
- Execute os testes pertinentes após cada etapa. Corrija regressões antes de avançar e registre o que foi executado, o resultado e qualquer lacuna de cobertura. Distinga emulação de validação em dispositivo físico.
- Use fixtures sintéticas ou autorizadas e sem dados pessoais. Registre origem e licença das fotos de teste quando aplicável.
- Atualize critérios, status, decisões e documentação junto das mudanças de comportamento. Registre comandos reproduzíveis e mantenha o backlog priorizado.
- Use Git para controle de versão. Preserve mudanças de terceiros e credenciais. Publicação, envio para remotos e distribuição externa dependem de autorização.
