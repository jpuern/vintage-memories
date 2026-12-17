# Requisitos do produto

## Objetivo

Transformar uma foto do dispositivo em uma fotografia vintage de forma rápida, com um resultado automático e controles opcionais. O público inclui pessoas sem experiência em edição.

## Jornada principal

1. Abrir o editor e escolher uma foto no seletor do dispositivo.
2. Ver automaticamente o resultado do último estilo válido ou do Vintage Classic no primeiro uso.
3. Comparar com a foto original e, se desejar, selecionar outro estilo ou ajustar a intensidade.
4. Salvar a imagem processada nas dimensões originais após normalização da orientação.

A primeira visita prepara a versão offline. Depois que o aplicativo concluir o cache, a pessoa pode reabri-lo, importar outra foto, editar e exportar em modo avião. A instalação é oferecida pelo navegador onde disponível.

## Escopo do MVP

| Área | Requisito |
| --- | --- |
| Importação | Uma imagem por vez. JPEG, PNG e WebP estáticos com decodificação válida. O aplicativo explica arquivos corrompidos, formatos fora do suporte inicial e limites excedidos. |
| Edição | Vintage Classic, Kodak 1970, Polaroid, Retro 1990, Classic Black & White e Cinematic Vintage. Intensidade de 0 a 100, inicialmente 100. |
| Comparação | Alternância imediata entre original e editada, acessível por toque e teclado, mantendo escala e enquadramento. |
| Preferência | Memorizar somente o ID do último estilo selecionado. Intensidade volta a 100 ao importar outra foto. Uma preferência inválida ou indisponível usa Vintage Classic. |
| Exportação | JPEG para JPEG de origem e PNG para PNG ou WebP de origem. Preservar transparência no PNG fora da moldura; JPEG usa qualidade inicial 0,92. Registrar o resultado em uma nova imagem. |
| Privacidade | Processamento no dispositivo. Sem contas, anúncios, telemetria, backend, APIs remotas ou armazenamento persistente de fotos. |
| Usabilidade | Uma tela, interface pt-BR, mobile-first, controles acessíveis e feedback de progresso e erros. |
| PWA | Manifesto, ícones, instalação quando suportada e operação offline após a preparação do cache. |

## Contrato da imagem

Uma foto de 4032 × 3024 com orientação EXIF de rotação de 90° é tratada e exportada como 3024 × 4032. O exportador mantém as dimensões orientadas sem recorte ou distorção. A moldura Polaroid ocupa parte da própria tela de saída e acomoda toda a foto em seu interior. O valor 0 desativa efeitos e moldura. A exportação recodifica a foto, portanto os bytes e metadados do arquivo de origem ficam fora do contrato. A qualidade da aparência e a preservação da composição são avaliadas com fotos autorizadas de referência.

A meta inicial de validação em celular é editar e exportar fotos de 12 megapixels com 4032 × 3024 pixels, inclusive na orientação vertical. A proteção inicial de entrada é 64 MiB de arquivo e 24 megapixels, sujeita aos limites demonstrados pelo navegador e ao perfil de memória da matriz de testes. Respeitar os dois limites é condição necessária para aceitação do arquivo. A garantia de capacidade depende dos testes de decodificação, renderização e codificação.

## Fora do MVP

Processamento em lote, presets personalizados, ajustes por efeito, compartilhamento nativo e empacotamento Android. Importação HEIC/HEIF, GIF e outros formatos animados fica para avaliação posterior com arquivos reais e testes de compatibilidade.
