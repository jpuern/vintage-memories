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
| Edição | Vintage Classic, Kodak 1970, Polaroid, Retro 1990, Classic Black & White e Cinematic Vintage. Intensidade de 0 a 100. O Vintage Classic aprovado começa em 100%. O fluxo principal mostra apenas os seis estilos do catálogo. |
| Comparação | Alternância imediata entre original e editada, acessível por toque e teclado, mantendo escala e enquadramento. |
| Visualização ampliada | Inspecionar a foto por pinça, duplo toque ou controles de teclado. Permitir deslocar, enquadrar e comparar mantendo a posição. A ampliação pertence apenas à visualização. |
| Preferência | Memorizar somente o ID do último estilo selecionado. A intensidade volta ao padrão do preset ao importar outra foto. Uma preferência inválida ou indisponível usa Vintage Classic. |
| Exportação | JPEG por padrão a 95%, com opção PNG independentemente do formato de origem. PNG preserva transparência. JPEG compõe áreas transparentes sobre branco. O nome normalizado inclui variante do filtro, estágio quando aplicável e intensidade capturada no início do salvamento. No laboratório experimental, inclui também o identificador da configuração. |
| Privacidade | Processamento no dispositivo. Sem contas, anúncios, analytics, telemetria, backend ou envio de fotos a serviços externos. O MVP usa memória de sessão e salva somente a foto que a pessoa pedir para exportar. |
| Usabilidade | Uma tela, interface pt-BR, mobile-first, controles acessíveis e feedback de progresso e erros. |
| PWA | Manifesto, ícones, instalação quando suportada e operação offline após a preparação do cache. |

## Contrato da imagem

Uma foto de 4032 × 3024 com orientação EXIF de rotação de 90° é tratada e exportada como 3024 × 4032. O exportador mantém as dimensões orientadas e a proporção. O motor proíbe deformações de rostos ou pessoas, cortes automáticos e mudanças de geometria além da normalização EXIF e do ajuste proporcional para prévia ou moldura. A moldura Polaroid ocupa parte da própria tela de saída e acomoda toda a foto em seu interior. O valor 0 desativa efeitos e moldura. O exportador gera JPEG ou PNG a partir dos pixels e descarta metadados sensíveis de origem, como coordenadas GPS, anotações pessoais e miniaturas EXIF. O resultado pode conter os descritores técnicos que o próprio encoder gerar. A qualidade visual e a preservação da composição serão avaliadas com fotos autorizadas. As referências do Vintage Classic foram usadas na VM-03. O refinamento definitivo será feito com amostras exportadas em resolução integral.

A meta inicial de validação em celular é editar e exportar fotos de 12 megapixels com 4032 × 3024 pixels, inclusive na orientação vertical. As proteções iniciais de entrada são configuráveis, com 64 MiB de arquivo e 24 megapixels como valores de partida. Ajustar os limites com base no perfil de memória da matriz de testes e nas capacidades do navegador. Respeitar os dois limites é condição necessária para aceitação do arquivo. A garantia de capacidade depende dos testes de decodificação, renderização e codificação.

## Fora do MVP

Processamento em lote, presets personalizados, ajustes por efeito, compartilhamento nativo e empacotamento Android. Importação HEIC/HEIF, GIF e outros formatos animados fica para avaliação posterior com arquivos reais e testes de compatibilidade.
