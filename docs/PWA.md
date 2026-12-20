# Instalação e publicação do Vintage Memories

## Versão 1.0.0

O endereço oficial é [Vintage Memories](https://jpuern.github.io/vintage-memories/). O build oferece [version.json](https://jpuern.github.io/vintage-memories/version.json) para conferência da versão. A publicação é validada no próprio endereço antes da tag e da GitHub Release.

## Build e escopo

Use Node.js 22 ou 24 conforme o README. Gere a pasta `dist` e sirva-a como arquivos estáticos por HTTPS. Para teste no próprio computador, o Chrome aceita o contexto seguro de loopback.

```powershell
npm run build
npm run preview
```

Para instalação em subdiretório, use o mesmo caminho canônico com barra final em todas as versões.

```powershell
$env:VINTAGE_BASE = '/vintage-memories/'
npm run build
npm run preview
Remove-Item Env:VINTAGE_BASE
```

Mantenha o mesmo valor durante o build e o preview. O manifesto usa nome **Vintage Memories**, nome curto **Vintage**, idioma pt-BR, display standalone, orientação livre, fundo e tema #191816. A URL inicial e o escopo são relativos ao manifesto. O build grava o ID estável a partir da base. Mudar origem ou base cria outra identidade de instalação. [Manifesto e ID](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/id)

A marca vem de `public/mark.svg`. O projeto distribui PNGs regulares de 192 e 512 px, maskables de 192 e 512 px, ícone Apple de 180 px e favicon PNG de 32 px além do SVG. Os elementos dourados dos maskables estão dentro da área segura circular de raio 40%. Os arquivos podem ser regenerados localmente com `node scripts/generate-pwa-icons.mjs` usando o navegador de teste já instalado. [Ícones adaptativos](https://web.dev/articles/maskable-icon)

## Instalação por plataforma

- **Android**. Abra o endereço HTTPS no Chrome. Use **Instalar aplicativo** quando o navegador oferecer o convite, ou o menu ⋮ e a opção **Instalar aplicativo** ou **Adicionar à tela inicial**, conforme a versão. Abra o ícone **Vintage** na tela inicial e confira se o navegador abriu o editor sem barra de endereço.
- **iPhone e iPad**. Abra no Safari, use **Compartilhar → Adicionar à Tela de Início**, habilite **Abrir como App da Web** quando disponível e toque em **Adicionar**. Em versões com menus diferentes, siga o guia do dispositivo. [Instruções do Safari](https://support.apple.com/guide/iphone/open-as-web-app-iphea86e5236/ios)
- **Desktop**. Em Chrome ou Edge, use a opção do app ou a opção de instalação do navegador. No Safari para macOS, procure **Adicionar ao Dock**. Os controles da própria página são ocultos em modo instalado detectado. O aplicativo nunca dispara o convite automaticamente. [Instalação em navegadores](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Installing)

## Compatibilidade observada

O responsável relatou uma avaliação inicial satisfatória do aplicativo publicado e do visualizador no Galaxy S23. A matriz física sistemática de exportação de alta resolução, instalação e atualização no iOS, compartilhamento, retomada em segundo plano e tecnologias assistivas continua pendente. Os testes automatizados da release usam Chromium em desktop e emulação.

## Roteiro físico no Galaxy S23

1. No Chrome do Galaxy, abra o endereço HTTPS confirmado no job de deploy do GitHub Pages. Aguarde a preparação inicial com a conexão ativa.
2. Aguarde **Disponível offline**, instale e abra pelo ícone. Confirme o ícone sob a máscara escolhida no One UI, a ausência da barra de endereço e a posição da barra de salvar junto à área segura.
3. Importe pelo seletor do telefone. Comece uma pinça diretamente na foto para abrir a ampliação. Compare Original/Editada na mesma posição, arraste e use **Enquadrar**. Teste também em paisagem. Minimize durante a edição e volte. Registre se a seleção e a posição visual permaneceram. O sistema pode encerrar o processo sob pressão de memória, o que termina a sessão.
4. Exporte um JPEG e um PNG. Confira dimensão, nome com filtro e intensidade, transparência do PNG e destino no aparelho. Se disponível, prepare o compartilhamento, abra a folha nativa e teste o cancelamento e a escolha de um destino local.
5. Ative o modo avião e desative Wi‑Fi. Reabra pelo ícone, importe outra foto do armazenamento local e teste os seis filtros e a exportação.
6. Com uma edição aberta, teste uma segunda versão no mesmo endereço. Confirme que a exportação em andamento termina. Salve e feche todas as janelas do app e as abas daquele endereço antes de reabrir para ativar a versão preparada.

Esse roteiro fica para execução física em Android e iOS. Os resultados registrados nesta etapa são do navegador desktop e de emulação.

## Cache, atualizações e diagnósticos

A instalação prepara um cache versionado de arquivos essenciais com integridade SHA-256 por recurso. Inclui página, manifesto, Workers, ícones, marca, LUT, papel e máscaras do Vintage Classic. Os outros cinco filtros usam o código empacotado. As variantes em `?dev=1` podem preparar um cache experimental separado. Fotos, miniaturas, arquivos exportados e destinos de compartilhamento ficam fora da lista de cache.

O build da 1.0.0 ocupa 3,34 MiB. O cache inicial reúne 2,49 MiB de arquivos essenciais, e os recursos de desenvolvimento acrescentam 0,84 MiB sob demanda. Durante a atualização, a versão ativa e a próxima podem coexistir em cache. [Método de medição](TEST_PLAN.md#auditoria-da-versão-100)

A instalação da nova versão falha como um conjunto quando falta um essencial ou o conteúdo não corresponde ao hash. A versão ativa continua servindo sua própria página e seus recursos. Pode haver duas versões em cache enquanto a atualização aguarda. O app informa a atualização na tela inicial. A ativação usa o ciclo natural do navegador, depois que as janelas e abas da versão anterior forem fechadas. Caches obsoletos do mesmo escopo são removidos após ativar. Um recurso perdido pode ser recuperado online se ainda corresponder ao build ativo. **Preparar uso offline** tenta repor os essenciais faltantes ou iniciar novamente o registro após uma primeira instalação incompleta. Se a recuperação falhar em um build substituído no servidor, verifique a nova versão online e reabra o app conforme o aviso. A disponibilidade também depende da retenção do cache pelo sistema.

**Salvar foto** mantém o download. Se o navegador declarar suporte a compartilhamento de arquivos, **Preparar compartilhamento** gera JPEG ou PNG e **Compartilhar foto** abre a folha do sistema por um segundo toque. O arquivo preparado conserva resolução e nome e fica acessível por até 60 segundos, ou até trocar ou remover a foto. Se o formato, filtro ou intensidade mudar, a ação de compartilhar volta a pedir a preparação da seleção atual. O Web Share exige HTTPS ou contexto seguro, suporte a arquivos e uma ação explícita. Depois de escolher um destino, esse destino controla o que fazer com a cópia. [Web Share API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Share_API)

A instalação a partir de outra aba do navegador depende do sinal que a plataforma disponibiliza. A interface reconhece o contexto standalone e o evento de instalação onde disponíveis. O roteiro físico também confirma recuperação ao minimizar, safe areas do sistema, seletor de fotos e destino real do download ou compartilhamento.

## Publicação no GitHub Pages

O [repositório público](https://github.com/jpuern/vintage-memories) hospeda o código e o fluxo de publicação. O [aplicativo oficial](https://jpuern.github.io/vintage-memories/) é servido pelo GitHub Pages.

Em GitHub Free, Pages requer um repositório público. A opção de usar um repositório privado depende do plano. Em uma conta pessoal, o site Pages é público mesmo quando o plano permite que o repositório seja privado. [GitHub Pages e visibilidade](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site)

### Primeira publicação e novas versões

1. Após as autorizações, vincule o repositório local ao repositório da conta pessoal e envie a branch `main`. Em **Settings → Pages → Build and deployment**, escolha **GitHub Actions** como origem. Confira também se **Enforce HTTPS** está habilitado.
2. Em **Actions → Publicar no GitHub Pages**, execute o workflow manualmente na `main` se a execução do primeiro push tiver ocorrido antes da configuração de Pages. Restrinja o ambiente `github-pages` à `main` se essa configuração estiver disponível.
3. A cada push na `main` e na execução manual, o workflow instala pelo lockfile, roda lint, checa tipos, executa os unitários, gera o build com `VINTAGE_BASE=/vintage-memories/` e executa a suíte E2E nesse caminho. Só então envia `dist` ao Pages. O ambiente de deploy recebe apenas as permissões de Pages e identidade necessárias. [Configuração de Pages por GitHub Actions](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
4. Abra o endereço HTTPS retornado pelo job de deploy. Confira manifesto, cache e, em uma sessão nova, importação e exportação nos seis filtros. As URLs relativas mantêm Workers, ícones, LUTs e máscaras dentro do escopo. O modo `?dev=1` carrega os recursos experimentais separadamente. Para repetir a verificação no endereço publicado em PowerShell:

```powershell
$env:PLAYWRIGHT_BASE_URL = 'https://jpuern.github.io/vintage-memories/'
npx playwright test tests/e2e/pwa.spec.ts --grep 'manifesto|os seis filtros'
Remove-Item Env:PLAYWRIGHT_BASE_URL
```

### Recuperação de versão

Se o workflow de validação falhar, corrija o problema na `main` e execute de novo. Se uma versão já publicada precisar ser desfeita, crie um commit de reversão após revisão e publique pela mesma esteira, no mesmo domínio e caminho. As sessões abertas continuam com a versão em cache até fecharem as janelas. Se houver remoção de recursos pelo navegador, reconecte-se, feche e reabra o app e aguarde **Disponível offline**. O botão **Preparar uso offline** permite tentar novamente. Limpar os dados do site fica como último recurso depois de salvar as fotos, pois remove caches e preferências locais.

### Auditoria para publicação

A revisão cobriu os 14 commits anteriores à preparação, 152 caminhos históricos e 34 versões binárias de imagens. As fixtures de decodificação são sintéticas; o JPEG de GPS usa coordenadas de teste 0°, 0°. O papel, as máscaras, as LUTs e os ícones têm origem registrada nos scripts e no [inventário do pacote autoral](HYBRID_AUTHORED_V1.md). As fotos da prancha comparativa são citadas no catálogo e permanecem fora do histórico e do build. A busca local por padrões de credenciais não retornou ocorrências. Antes do primeiro push, o responsável autorizou o repositório público, a redistribuição dos cinco derivados autorais e a substituição do e-mail pessoal pelo endereço GitHub noreply. Foram verificadas as árvores, mensagens, datas e a ordem dos 15 commits após a troca. A referência de recuperação fica somente no repositório local.
