# Fases de desenvolvimento

**Fase atual:** fluxo vertical (Fase 2). A Foundation, a VM-02 e a VM-03 foram aprovadas funcionalmente. A VM-04 foi aprovada tecnicamente. A avaliação estética não aprovou as versões atuais como definitivas. A arquitetura híbrida foi aprovada e o laboratório está disponível com pacotes sintético e autoral. A integração autoral foi aprovada tecnicamente. O Reference Candidate a 100% foi escolhido como base para o [refinamento final](VINTAGE_FINAL_CANDIDATE.md). A aprovação estética do Final Candidate segue pendente. A escolha estética antecede a VM-05. Consulte a [proposta híbrida](VINTAGE_HYBRID_PROPOSAL.md).

| Fase | Trabalho | Marco de saída |
| --- | --- | --- |
| 0. Fundação | Inspecionar ambiente, rever o escopo, documentar arquitetura, design, testes e backlog. | Documentação revisada, riscos conhecidos registrados e aprovação para implementar. |
| 1. Foundation | Configurar Vite, TypeScript, lint, formatação e testes. Criar a tela inicial e utilitários do motor. | Instalação reprodutível, build, lint, tipos e testes executados com comandos documentados. |
| 2. Fluxo vertical | Importação, orientação, motor Canvas, Vintage Classic, comparação, intensidade e JPEG/PNG. | Fluxo importação → prévia → comparação → exportação testado com uma imagem comum e amostras com EXIF e transparência. |
| 3. Catálogo e UX | Implementar cinco estilos restantes, calibrar os seis, persistir estilo e concluir os estados de interface. | Presets revisados com fixtures, controles acessíveis e fluxo responsivo validado. |
| 4. PWA e robustez | Manifesto, instalação e validação em dispositivos do cache offline inicial, limites e medições de desempenho. | Fluxo offline e atualização testados no build. Importação e exportação de 12 MP aferidas na matriz móvel. |
| 5. Validação do MVP | Regressão, revisão visual, compatibilidade, desempenho e documentação final de uso. | Evidências e lacunas registradas. Autorização de publicação tratada à parte. |

Após o MVP, estudar exportação e compartilhamento nativo, formato HEIC, edição em lote, presets personalizados, ajustes por efeito e empacotamento Android. Priorizar com evidências de uso e custo técnico.

[Backlog e dependências](TASKS.md)
