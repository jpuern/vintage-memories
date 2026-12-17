# Avaliação experimental do Vintage Classic

## Como comparar

Importe a mesma foto uma vez e escolha uma das quatro opções em **Comparação experimental**. O controle mantém a intensidade ao trocar de versão. O botão **Original** mostra a fonte. Em 0%, todas as versões exibem a fonte; em 85%, é possível comparar a intensidade inicial comum. **Salvar foto** exporta a versão selecionada em resolução original.

## Leitura das três referências

O original tem cinzas relativamente neutros, piso claro, madeira quente, azul esverdeado, rosa e detalhes escuros definidos. A referência vintage desloca parede e piso para âmbar, dá maior profundidade ao móvel e ao cabelo e preserva sinais de rosa e verde-água. O papel aparece sobretudo como grão fino. As linhas longas das bordas são predominantemente retas, com falhas claras irregulares e rachaduras concentradas em alguns cantos.

No JPEG exportado pelo v1, os neutros pendem para bege amarelado e verde-oliva, com menos separação entre superfícies semelhantes. As nuvens de textura ficam visíveis em áreas planas e o halo contínuo acompanha o perímetro ondulado. Isso reduz o destaque das regiões de interesse. A revisão usa gradação seletiva por luminância e cromaticidade, grão separado das fibras e desgaste com lacunas, sem halo perimetral contínuo. As referências pessoais foram examinadas localmente e ficaram fora do repositório, do build e dos testes.

## Configurações a 100%

Todas as versões usam 85% como padrão inicial. O v1 conserva os parâmetros e a identidade procedural originais. As três variantes partilham a família de seeds do ensaio v2. Assim, as diferenças de estilo podem ser avaliadas a partir de um campo procedural comum, com densidade e cobertura próprias de cada versão.

| Controle | Vintage Classic v1 | A · Soft Vintage | B · Classic Amber | C · Antique Print |
| --- | --- | --- | --- | --- |
| Contraste, saturação, fade | 0,92 / 0,62 / 0,075 | 1,015 / 0,89 / 0,012 | 1,06 / 0,78 / 0,012 | 1,085 / 0,69 / 0,012 |
| Temperatura, sépia | 0,56 / 0,49 | 0,29 / 0,10 | 0,43 / 0,18 | 0,46 / 0,23 |
| Gradação RGB nos meios-tons | +10 / +1 / −13 | +10 / 0 / −5 | +19 / −1 / −9 | +22 / −2 / −12 |
| Curva tonal após configuração base | Suave com extremos menos separados | S discreto com maior preservação cromática | Base de sombra elevada, meios-tons mais densos e realces creme | Mesma curva de B com mais contraste e gradação de sombras mais quente |
| Papel e grão | 15 / 14; manchas de escala grossa e textura difusa | 7 / 10 | 10 / 13 | 13 / 16 |
| Vinheta máxima | 0,25 | 0,10 | 0,19 | 0,23 |
| Bordas | Faixa ondulada contínua de largura nominal 0,63% do lado maior | Falhas de até 0,37% do lado menor | Falhas de até 0,74% e uma dobra dominante | Falhas de até 1,2% e até dois cantos com dobras |
| Arranhões, poeira, abrasões | 13 traços, 113 partículas e 12 manchas difusas | Marcas com 47% da força de C | Marcas com 80% da força de C | Até 19 traços afilados, 76 partículas e seis manchas periféricas pequenas |

A curva de B e C mapeia 0→0,040, 0,17→0,129, 0,44→0,422, 0,73→0,742 e 1→0,978 antes de contraste e compensação dos extremos. A curva de A mapeia 0→0,033, 0,17→0,155, 0,44→0,435, 0,73→0,738 e 1→0,980. Em A/B/C, a intensidade da tonalização cai conforme aumenta a cromaticidade. A correção de verde incide sobre o excedente de G em relação a R e B. Isso preserva diferenças entre cores e reduz a incidência do âmbar em áreas já coloridas, inclusive na pele, sem depender de reconhecimento de conteúdo.

O grão de filme varia com a luminância. As fibras de papel combinam campos de 218 e 73 células, com aspecto direcional e sem o campo amplo do v1. As falhas de borda são posições amostradas em segmentos retos. Os cantos usam intensidades assimétricas e dobras curtas com uma linha de luz e sombra estreita. As marcas preservam a posição dos pixels e o canal alfa. Na exportação, a posição relativa permanece fixa. Grãos e marcas que ocupam menos de um pixel podem ser amostrados de maneira diferente.

As configurações canônicas estão em [vintage-classic.ts](../src/engine/vintage-classic.ts) e [vintage-variations.ts](../src/engine/vintage-variations.ts).
