# Fases de desenvolvimento

**Fase atual:** PWA e robustez (Fase 4). Os seis filtros foram aprovados para o MVP e a interface definitiva está implementada. O app está publicado no GitHub Pages e passou pela avaliação inicial no Galaxy S23. A nova experiência de ampliação segue para avaliação física. Consulte o [design](DESIGN.md) e o [catálogo](PRESET_CATALOG.md).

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

A instalação e o fluxo básico tiveram avaliação inicial satisfatória no Galaxy S23. Seguem pendentes a verificação física do zoom, a matriz de capacidade, o compartilhamento e o ciclo de vida nos aparelhos restantes. [Instalação e publicação](PWA.md)
