# Design e experiência

A interface do Vintage Memories usa a fotografia como área principal de trabalho. A identidade combina tipografia serifada, um símbolo próprio de abertura fotográfica e superfícies escuras de baixo brilho. O símbolo e os ícones são SVGs locais. As fontes vêm do sistema e a tela inicial usa uma composição abstrata em CSS.

| Papel | Valor |
| --- | --- |
| Fundo | `#191816` |
| Superfície | `#292622` e painel `#211F1C` |
| Ação principal e seleção | `#C5A478` |
| Texto principal | `#F4E7D4` |
| Texto secundário | `#BCB1A3` |
| Títulos | Georgia, Times New Roman ou serif do sistema |
| Controles | Fonte sem serifa do sistema |

## Tela inicial e navegação

A abertura apresenta a marca, **Novas fotos. Antigas lembranças.**, a ação **Escolher foto** e a indicação de edição local e privada. O selo **Disponível offline** aparece quando o Service Worker que controla a página confirma que o cache da sua versão contém todos os recursos esperados. Em desenvolvimento local, o selo permanece oculto.

A importação abre diretamente o editor e leva o foco ao título. Uma falha na troca mantém a fotografia anterior e anuncia a mensagem. **Voltar à tela inicial** remove a fotografia da sessão, cancela importações ou exportações pendentes e devolve o foco a **Escolher foto**. Somente o ID do último filtro oficial é memorizado. Se o armazenamento estiver indisponível, o editor continua utilizável.

## Editor

- A foto ocupa uma área neutra e mantém a proporção. No celular, a altura máxima usa até 57% da altura estável da viewport em retrato e 55% em paisagem curta. A margem interna da área foi reduzida para 3 px. A identificação mostra nome de arquivo e dimensões orientadas originais.
- **Original** e **Editada** são ações explícitas de comparação. No celular, mantenha um dedo pressionado por um instante para mostrar temporariamente o original. Ao começar uma pinça, o visualizador abre e continua o gesto dos dois dedos. O toque curto mantém a versão selecionada. Em 0%, a prévia é sempre a original.
- A galeria contém seis miniaturas da própria foto, sempre na intensidade padrão de cada filtro. O cartão selecionado tem borda, marca de confirmação e estado nativo de seleção acessível. No celular, a lista desliza lateralmente. Em telas largas, as miniaturas ocupam uma grade no painel ao lado da foto.
- A intensidade exibe o valor percentual e oferece **Restaurar padrão**. Filtros e laboratório mantêm as versões e os parâmetros aprovados. O modo `?dev=1` exibe as ferramentas técnicas e variantes históricas.
- **Salvar foto** fica no painel de edição em desktop e numa barra inferior em celulares. O seletor compacto mostra JPEG ou PNG. O progresso e as falhas são anunciados. A ação fica indisponível durante o salvamento e o link de download permanece disponível por um curto período.

## Visualizador ampliado

**Ampliar foto** abre um diálogo que ocupa a área útil do aplicativo e respeita as áreas seguras. A abertura enquadra a foto inteira. Pinça, duplo toque e os botões **+** e **−** ampliam até 400%. Depois de ampliar, arraste a foto ou mova o enquadramento com as setas do teclado. **Enquadrar** restaura a visão inteira. **Original** e **Editada** mantêm a posição e o nível de zoom. Começar a pinça na prévia do editor abre o visualizador diretamente. O toque longo de um dedo mostra temporariamente a original na prévia do editor.

O foco entra no botão de fechar, permanece no diálogo e retorna a **Ampliar foto** ao fechar. Use **Esc** para fechar. Com foco na área da foto, use **+**, **−**, as setas e **0** ou **Home** para enquadrar.

## Responsividade e acessibilidade

As margens respeitam as áreas seguras. A barra de exportação fica disponível durante a rolagem e o conteúdo recebe espaço inferior para alcançar os controles. No desktop, a imagem e o painel ficam lado a lado. As ações de edição têm foco visível e os controles principais têm altura mínima de 44 CSS px. A galeria usa botões de opção nativos, com seleção pelo teclado, e os botões de comparação anunciam seu estado. A preferência de movimento reduzido desativa as transições. Estados importantes usam regiões de status e alerta.

A validação desktop e mobile simulada está no [plano de testes](TEST_PLAN.md). O responsável avaliou o aplicativo publicado e as melhorias do visualizador no Galaxy S23 e aprovou o escopo visual do MVP. A matriz completa em aparelhos físicos continua pendente.

## Instalação e compartilhamento

O convite de instalação aparece na abertura quando o navegador oferece a ação. O aplicativo oferece instruções manuais em navegadores sem convite e oculta os controles em modo instalado detectado. O compartilhamento nativo é uma ação separada e o download permanece acessível. [Instalação e plataformas](PWA.md)
