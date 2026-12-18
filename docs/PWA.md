# Instalação e publicação do Vintage Memories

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

## Roteiro físico no Galaxy S23

1. Use um endereço HTTPS autorizado. Para teste privado antes da publicação, execute `npm run build` e `npm run preview` no computador. No Galaxy, habilite **Depuração USB** em **Opções do desenvolvedor**, conecte o aparelho por cabo de dados e aceite o pareamento no telefone. Abra `chrome://inspect/#devices` no Chrome do computador, selecione **Port forwarding** e mapeie a porta 4173 do telefone para `localhost:4173` no computador. Habilite o encaminhamento. Abra `http://localhost:4173/` no Chrome do telefone e mantenha a conexão durante a preparação inicial. [Encaminhamento por USB](https://developer.chrome.com/docs/devtools/remote-debugging/local-server/)
2. Aguarde **Disponível offline**, instale e abra pelo ícone. Confirme o ícone sob a máscara escolhida no One UI, a ausência da barra de endereço e a posição da barra de salvar junto à área segura.
3. Importe pelo seletor do telefone. Compare Original/Editada, gire o aparelho, minimize durante a edição e volte. Registre se a seleção e a posição visual permaneceram. O sistema pode encerrar o processo sob pressão de memória, o que termina a sessão.
4. Exporte um JPEG e um PNG. Confira dimensão, nome com filtro e intensidade, transparência do PNG e destino no aparelho. Se disponível, prepare o compartilhamento, abra a folha nativa e teste o cancelamento e a escolha de um destino local.
5. Ative o modo avião e desative Wi‑Fi. Reabra pelo ícone, importe outra foto do armazenamento local e teste os seis filtros e a exportação. Em teste por USB, confirme offline após a página estar em cache e sem o encaminhamento ativo.
6. Com uma edição aberta, teste uma segunda versão no mesmo endereço. Confirme que a exportação em andamento termina. Salve e feche todas as janelas do app e as abas daquele endereço antes de reabrir para ativar a versão preparada.

Esse roteiro fica para execução física em Android e iOS. Os resultados registrados nesta etapa são do navegador desktop e de emulação.

## Cache, atualizações e diagnósticos

A instalação prepara um cache versionado de arquivos essenciais com integridade SHA-256 por recurso. Inclui página, manifesto, Workers, ícones, marca, LUT, papel e máscaras do Vintage Classic. Os outros cinco filtros usam o código empacotado. As variantes em `?dev=1` podem preparar um cache experimental separado. Fotos, miniaturas, arquivos exportados e destinos de compartilhamento ficam fora da lista de cache.

O build completo da VM-07 ocupa **3.486.609 bytes (3,33 MiB)**. O cache essencial soma **2.595.675 bytes (2,48 MiB)**. A preparação completa do modo de desenvolvimento pode somar **885.145 bytes (0,84 MiB)**. A medição soma o tamanho dos arquivos no disco antes de compressão HTTP e não inclui o custo interno do armazenamento no navegador. Durante uma atualização a versão ativa e a próxima podem coexistir temporariamente.

A instalação da nova versão falha como um conjunto quando falta um essencial ou o conteúdo não corresponde ao hash. A versão ativa continua servindo sua própria página e seus recursos. Pode haver duas versões em cache enquanto a atualização aguarda. O app informa a atualização na tela inicial. A ativação usa o ciclo natural do navegador, depois que as janelas e abas da versão anterior forem fechadas. Caches obsoletos do mesmo escopo são removidos após ativar. Um recurso perdido pode ser recuperado online se ainda corresponder ao build ativo. **Preparar uso offline** tenta repor os essenciais faltantes. Se a recuperação falhar em um build substituído no servidor, verifique a nova versão online e reabra o app conforme o aviso. A disponibilidade também depende da retenção do cache pelo sistema.

**Salvar foto** mantém o download. Se o navegador declarar suporte a compartilhamento de arquivos, **Preparar compartilhamento** gera JPEG ou PNG e **Compartilhar foto** abre a folha do sistema por um segundo toque. O arquivo preparado conserva resolução e nome e fica acessível por até 60 segundos, ou até trocar ou remover a foto. Se o formato, filtro ou intensidade mudar, a ação de compartilhar volta a pedir a preparação da seleção atual. O Web Share exige HTTPS ou contexto seguro, suporte a arquivos e uma ação explícita. Depois de escolher um destino, esse destino controla o que fazer com a cópia. [Web Share API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Share_API)

A instalação a partir de outra aba do navegador depende do sinal que a plataforma disponibiliza. A interface reconhece o contexto standalone e o evento de instalação onde disponíveis. O roteiro físico também confirma recuperação ao minimizar, safe areas do sistema, seletor de fotos e destino real do download ou compartilhamento.

## Hospedagem recomendada

**Cloudflare Pages com Direct Upload pelo painel** é a alternativa mais simples para testar sob HTTPS sem configurar Git remoto. Depois da autorização, gere o build com a base `/`, crie um projeto de Direct Upload e envie o conteúdo de `dist/` como pasta ou ZIP. Use o domínio HTTPS `.pages.dev` e confira o manifesto, a versão offline e o ícone no aparelho. Atualizações usam um novo upload no mesmo projeto. O arquivo `_headers` do build permite revalidação do HTML, manifesto e Service Worker e cache longo dos recursos com hash no nome. Mantenha os arquivos do build intactos e desative transformações que alterem seus bytes. Domínio próprio é opcional e pode ter custo de registro. O upload pelo painel aceita até 1.000 arquivos de até 25 MiB cada, dentro dos limites do plano gratuito. Ele dispensa builds na nuvem. Direct Upload pelo painel e integração Git usam fluxos de projeto distintos. [Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/) · [Limites do plano](https://developers.cloudflare.com/pages/platform/limits/) · [Cabeçalhos de cache](https://developers.cloudflare.com/pages/configuration/headers/)

**GitHub Pages** é outra opção quando houver autorização para usar um repositório remoto. Em projetos gratuitos, use um repositório público, publique `dist/` por GitHub Actions, habilite HTTPS e configure `VINTAGE_BASE` com o nome do repositório. O envio manual ao Cloudflare evita essa dependência para o primeiro teste. [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) · [Configuração estática do Vite](https://vite.dev/guide/static-deploy.html)
