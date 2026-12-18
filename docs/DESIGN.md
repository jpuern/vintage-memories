# Design e experiência

## Direção visual

Estúdio fotográfico analógico com fundo creme, superfícies bege, detalhes em marrom e tipografia elegante. A foto ocupa a maior área útil da tela. Controles, rótulos e marca têm pouca competição visual com a imagem.

| Papel | Proposta inicial |
| --- | --- |
| Fundo | Creme `#F7F2E8` |
| Superfície | Bege `#EBDFCE` |
| Texto principal | Marrom escuro `#30241E` |
| Texto secundário | Marrom acinzentado `#67564A` |
| Ação primária e foco | Marrom `#704A36`, com texto claro no preenchimento |
| Tipografia | Georgia ou serif do sistema para título. Fonte do sistema sem serifa para controles e textos. |

A paleta é uma proposta para a primeira implementação. Validar contraste nos estados selecionado, desabilitado, erro e foco.

## Uma tela

Na VM-02, a tela mostra **Escolher foto**, os formatos previstos e o aviso de privacidade. A foto válida aparece inteira com o título **Foto original** e um nome acessível que inclui as dimensões orientadas da fonte. Áreas transparentes aparecem sobre um fundo quadriculado da interface. Durante a troca, o editor mantém a prévia anterior, anuncia o carregamento e permite cancelar por **Remover foto**. Se a nova foto falhar, a prévia anterior permanece.

O editor inicia a prévia com Vintage Classic a 100%. O seletor **Filtro** lista os seis estilos. Os botões **Original** e o nome do filtro alternam as duas prévias. Em 0%, o editor mostra a fonte original. **Restaurar padrão** repõe a intensidade inicial do estilo selecionado. Ao trocar de foto, o próximo arquivo usa a intensidade padrão. O modo `?dev=1` inclui variantes históricas e o Calibration Lab.

Na VM-04, um seletor JPEG/PNG acompanha a ação principal **Salvar foto**. O botão fica disponível quando a intensidade atual está pronta e desabilitado durante o salvamento. A interface anuncia preparação, processamento e geração do arquivo. Um link permite repetir o download se a abertura automática for bloqueada pelo navegador. Trocar ou remover a foto cancela o salvamento pendente.

No editor completo, a abertura mostra um espaço de foto com uma ação clara, **Escolher foto**. Após importar, mostrar a foto e o alternador **Original / Editada**, os seis estilos, a intensidade e **Salvar foto**. **Trocar foto** usa o mesmo seletor. Em telas largas, organizar os controles ao lado da imagem quando isso preservar sua área útil. Em telas estreitas, exibir os controles abaixo da foto, sem rolagem horizontal da página. Usar o mesmo fluxo para fotos horizontais, verticais e quadradas.

A comparação mantém o canvas de prévia no mesmo lugar. O controle de intensidade apresenta valor percentual e aceita teclado. Estilos têm rótulos completos e indicação de seleção por texto ou forma, além da cor. O editor apresenta mensagens de processamento, erro e conclusão, sem bloquear a navegação de modo desnecessário. Ao falhar uma nova importação, preservar a edição anterior.

## Acessibilidade e plataformas

- Usar elementos nativos, nomes acessíveis, foco visível e uma ordem de tabulação compatível com a ordem visual.
- Almejar WCAG 2.2 AA, com alvo de toque de 44 × 44 CSS px para as ações principais e suporte a zoom e texto ampliado.
- Anunciar estados concluídos e erros ao leitor de tela. Evitar anunciar cada atualização dos pixels durante o ajuste.
- Usar o menu do navegador para instalação quando o ambiente não oferecer uma ação própria no editor. Validar o fluxo de tela inicial no Chrome Android e no Safari iOS. [Instalação de PWA](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Installing)
