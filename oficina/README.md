# Como manter as páginas

[Quero simplesmente ler](https://git-poetic.github.io/verse-control/) · [Guia de contribuição](../CONTRIBUTING.md)

O GitHub Pages publica a raiz de `main`. Não há servidor próprio, senhas no código ou serviço de votação contratado. As páginas guardam os poemas, as leituras alternativas, as explicações e o estilo para uso offline. A atualização das propostas e das médias públicas precisa de internet.

## Antes de publicar

1. Edite os textos ou os arquivos da oficina na sua cópia de trabalho. Para acrescentar um poema, inclua a pasta em `BOOKS` em [montar.py](montar.py) e atualize [temas](../TEMAS.md), [créditos](../CREDITOS.md) e [índice de leitura](../README.md). A lista de poemas da capa é gerada automaticamente.
2. Na raiz do projeto, com Python 3.9 ou superior, sem instalar pacotes, rode os dois comandos abaixo. O primeiro recompõe os blocos da oficina nos HTML. O segundo acusa páginas desatualizadas. Ambos comparam cada poema e tradução em Markdown com os versos do corpo da edição.
3. Confira a página no computador e no celular, a impressão e os links. Inclua o HTML atualizado na proposta. Para uma mudança editorial, mostre ao mantenedor o texto, os motivos e a revisão exata que ele decidirá se aceita.

```sh
python3 oficina/montar.py
python3 oficina/montar.py --check
```

O corpo de cada poema, o desenho da capa e as licenças das fontes são mantidos nos próprios HTML. Os trechos delimitados por `tema`, `paleta`, `paisagem`, `oficina`, `estante` e `caderno` são gerados. As fontes comuns ficam em [tema.css](tema.css), [tema.js](tema.js), [leitura.css](leitura.css) e [leitura.js](leitura.js). A impressão usa as regras claras da edição original.

A montagem incorpora [mar.webp](mar.webp) na capa para que a paisagem funcione também offline. A vinheta do litoral, gerada com IA para a oficina, adapta o contraste aos temas claros e escuros em [temas.css](temas.css). Os nomes das cores em ambos os idiomas ficam em `PALETTE` de [montar.py](montar.py). Pêssego (*Peach*) e Poente (*Dusk*) mantêm os valores internos `poente-claro` e `poente` para preservar a preferência salva. A lua aplica um filtro vermelho de tela. A preferência `verse-control:sleep` é independente da paleta e vale para a estante e os poemas. O filtro não altera a impressão, a tela do aparelho ou outros aplicativos.

## Versão do site

Na capa e nos poemas, [revisao.js](revisao.js) consulta as publicações de `main` no ambiente `github-pages`. Compara a última modificação do HTML com o intervalo da publicação para evitar apontar uma página antiga para um commit que ainda não chegou ao site. Guarda o resultado na sessão por data do documento. Sem correspondência, fora do Pages ou sem acesso à API, fica o link para o histórico. O indicador não é impresso. A montagem atualiza o bloco `revisao` de cada página.

## Notas da tradução

Edite o `commentary.md` da pasta do poema. A montagem inclui as notas no HTML, ao lado de **Entender o poema**. O link `#notas` abre a seção. Não é preciso editar o HTML nem manter uma segunda cópia das notas.

Use um título `#`, a linha de navegação iniciada por `[Original](original.md) · ` e uma linha em branco entre os blocos. A página usa sua própria navegação. [notas.py](notas.py) aceita subtítulos `##`, parágrafos, itálico, negrito, links, citações com `> ` em cada verso e tabelas com a primeira coluna como cabeçalho das linhas. Confira os links, em especial os de outras versões, depois de rodar a montagem.

Para dar títulos nos dois idiomas a uma explicação ou nota, use `# Título em português / Title in English`. Em uma explicação, o texto em inglês começa depois de `## In English`. Nas notas, use um parágrafo iniciado por `*English note.*` ou `*Editorial note.*`. A interface mostra a leitura no idioma escolhido e deixa a outra disponível na mesma página. Confira a abertura das notas completas e das fontes nos dois idiomas.

## Fichas de avaliação e propostas

Mantenha a mesma edição e as mesmas notas em `avaliacao.md` e `avaliacao.en.md`. A segunda ficha indica a versão no primeiro parágrafo. Separe a leitura sem pontuação com `## Declamabilidade` e `## Reading aloud`. Confira a correspondência entre [os critérios em português](../AVALIACAO.md) e [a versão inglesa](../AVALIACAO.en.md). O painel `#nota` identifica a edição avaliada mesmo quando o leitor escolhe outra tradução.

Para a proposta fixa de Visão, `versoes/pr-1.md` preserva o texto recebido do GitHub. A apresentação em `versoes/pr-1.en.md` mantém os mesmos versos. A atualização pública compara o original com a ponta e o corpo da proposta.

Na sala, `?p=julio-salusse/visao&lang=en&stanza=1` abre as quatro primeiras quadras a 1×, em ordem sorteada. O leitor inicia a reprodução. Sem `stanza`, abre-se o poema inteiro.

Na escuta às cegas, **Em série** mostra a duração aproximada de uma volta completa, considerando o trecho, a velocidade e os intervalos entre as leituras. O fim da sequência mantém as letras em segredo. Depois da revelação, o comparador abre a favorita da rodada ou, sem marcação, a leitura ativa. O segundo texto é a edição em destaque. Se ela já for a escolhida, em *Visão* aparece a V4 e nos demais poemas a primeira alternativa disponível.

Em *Visão*, o atalho do cavaleiro abre a proposta nº 1 em `#snapshot`. Ao arquivar a proposta, confira também esse destino em [leitor.js](sala/leitor.js). O par com pausas ajustadas tem sorteio próprio. O botão de volta recupera as quatro letras e a preferência da rodada anterior.

## Uma estante por tema

[catalogo.py](catalogo.py) lê os índices em Markdown. Em [POETAS.md](../POETAS.md), registre uma única vez o nome tal como aparece em `original.md`, o ano de nascimento, o de morte e o link da fonte biográfica. Os anos aparecem ao lado do nome na capa. Sem dados confirmados, omita a linha do autor. Mantenha os índices [PT](../README.md) e [EN](../README.en.md) em acordo com a capa.

Em [TEMAS.md](../TEMAS.md), cada linha gera um filtro e uma pista de leitura. Um tema reservado, sem poemas, oferece o formulário de sugestão. [temas.js](temas.js) e [temas.css](temas.css) cuidam da seleção e da aparência. O endereço pode ser compartilhado, por exemplo [#tema-aparencias](https://git-poetic.github.io/verse-control/#tema-aparencias). Para preservar os links, mantenha o nome do tema estável.

Em [CREDITOS.md](../CREDITOS.md), use o título do original e o número permanente da tradução. A montagem confere se há exatamente um registro por versão. Anote a participação humana ou da ferramenta, o modelo, o build e o registro disponível. Se faltar documentação, não deduza o modelo. Não use barras verticais nas células. A primeira tabela de créditos é obrigatória. A indicação do colaborador basta para o nome exibido. A segunda tabela, opcional, registra somente sequências integrais cotejadas em respostas exportadas. Use a mesma chave de poema e versão, o `model_slug` literal da mensagem, data UTC no formato `AAAA-MM-DD hh:mm:ss` e a contagem conferida (por exemplo, `14/14`). O gerador confere a contagem contra a tradução, não contra arquivos privados. Não infira o build nem publique identificadores de conta.

Na coluna **Registro**, delimite os versos de qualquer cotejo parcial. Em [creditos.en.json](creditos.en.json), use o texto dessa célula como chave e a tradução como valor. A ficha e a sala de escuta usam a mesma tradução. Data, modelo e build vêm diretamente de [CREDITOS.md](../CREDITOS.md).

**Dois poemas com o mesmo título.** Preserve o título em `original.md`. Para o novo poema, use “Título · Autor” em `BOOKS` e em `CREDITOS.md`. Esse nome também identifica as conversas e os votos. Mantenha o nome usado no primeiro poema para preservar os votos antigos. Em `TEMAS.md`, identifique pastas homônimas pelo caminho completo para ambos os autores.

## Cada leitura no seu lugar

Para cada novo poema, proponha como destaque a tradução que recomenda e explique essa escolha. As demais ficam acessíveis para a discussão. Não é preciso esperar uma votação prévia. A escolha pode mudar depois, preservando textos e créditos.

Os seletores de idioma e de cores são independentes. [temas.js](temas.js) controla a capa e [idioma.js](idioma.js) aplica a preferência à oficina. Os dois usam `verse-control:lang` com `pt` ou `en`. Para enviar a capa em inglês, use [a edição EN](https://git-poetic.github.io/verse-control/?lang=en). Em `TEMAS.md`, escreva as pistas nas duas línguas. Ao criar um novo rótulo de versão em `montar.py`, acrescente a tradução em `names`.

[comparar.py](comparar.py) inclui os textos e créditos no HTML e oferece os textos completos sem JavaScript. [comparar.js](comparar.js) e [comparar.css](comparar.css) alinham as leituras pela posição na estrofe. O destaque compara palavras e pontuação, inclusive maiúsculas. Não identifica equivalências de sentido nem rastreia palavras deslocadas para outro verso. Quando as estrofes têm extensões diferentes, o original aparece em bloco.

O endereço `#versoes-1-3-4-s` abre V1 e V3 na quarta estrofe com o original. Use zero para o poema inteiro. O original vem marcado por padrão, inclusive nos links sem sufixo. O sufixo opcional segue a ordem `s` para mostrar ou `n` para ocultar o original, `d` para só as diferenças, `p` para suprimir o destaque e `a` para comparar todas as versões, como em [Duas Almas](https://git-poetic.github.io/verse-control/alceu-wamosy/duas-almas/bilingual.html#versoes-1-2-0-sa).

Em **Todas as versões**, cada verso do original é seguido de V1, V2 e das demais traduções em ordem numérica. Essa disposição vertical vale no celular e no computador. Se o número de versos divergir, só a estrofe em questão aparece em blocos. Preservam-se o trecho e a escolha de mostrar o original. Os controles de diferenças voltam com o par selecionado ao desmarcar a opção. O link não contém votos. O [formulário de tradução](../.github/ISSUE_TEMPLATE/translation.yml) recebe o título e o trecho de referência. Uma sugestão começa como conversa pública, sem substituir o texto em destaque.

### Fontes e versões

- [alternar.js](alternar.js) monta o seletor acima do poema a partir das leituras e dos rótulos bilíngues já presentes na página. A barra acompanha o poema até a entrada da oficina, inclusive com o IPA ligado. Ao trocar de versão, o primeiro verso com início visível serve de referência pela estrofe e pela posição dentro dela. A segunda coluna segue a escolha do leitor, inclusive ao imprimir. O endereço `?v=2` abre a V2. Uma versão ausente ou inválida abre a edição em destaque. A escolha é independente do comparador, das estrelas e do voto de preferência.
- Para títulos diferentes, a montagem lê a primeira linha do Markdown de cada tradução. Leituras antigas sem arquivo próprio usam o título da edição em destaque. Confira também os recuos de Longfellow e os nomes das versões em telas estreitas.

- A pasta `explicacao/` de cada poema contém um `README.md` para editar. A nota em `avaliacao.md` segue a [rubrica](../AVALIACAO.md). Use um título com #, parágrafos separados por linhas em branco e, se necessário, *itálico*, **negrito** e subtítulos com ##.
- Termine cada ficha de avaliação com o título `## Declamabilidade` e uma sugestão concreta de leitura. A página mostra essa parte em `#voz`, separada da nota. Registre uma experiência real de declamação apenas se tiver sido feita e identificada como tal.
- As versões completas são numeradas em ordem de registro. A primeira linha de uma leitura arquivada aponta para ela em `alternatives.md`. Para duas versões com a mesma abertura, dê a cada uma seu próprio arquivo em `versoes/`. O registro intermediário de *Vision* é uma transcrição de trabalho. Sua procedência está descrita nas [variantes](../julio-salusse/visao/alternatives.md).
- A [quarta leitura](../julio-salusse/visao/versoes/04.md) e a [descrição da proposta](../julio-salusse/visao/versoes/pr-1.md) reproduzem o [PR nº 1 nessa revisão](https://github.com/git-poetic/verse-control/pull/1/changes/dcb69e058f77d41062a11adea4151b6388c07c508d32a35b6bfe5bbafed4de66). O HTML compara as aberturas mesmo offline. A API pública do GitHub permite substituir o recorte por uma atualização quando a proposta muda, ou retirá-lo se ela for encerrada. A quarta versão continua no arquivo.
- Para as demais propostas abertas contra `main`, a página procura alterações no original, tradução, alternativas, comentário, avaliação, explicação ou versões em Markdown do próprio poema. Regenerar `bilingual.html` não põe a proposta no painel do leitor. O título e as mudanças editoriais ficam visíveis. A descrição completa fica no GitHub. Para destacar uma nota de leitura na página, delimite apenas essa parte do texto do PR com `<!-- leitura -->` e `<!-- /leitura -->`. Ela aceita texto, ênfases simples e tabelas de duas colunas. Essa marcação é opcional e não protege informação privada.
- Na aceitação de outra tradução, preserve a edição anterior em arquivo, sem trocar o número dela. Atualize a entrada publicada e o campo `edition` em `BOOKS`. Atualize a nota, o histórico e o HTML. Retire a configuração `snapshot` da proposta resolvida. Confira o resultado antes de incorporar. Nunca reaproveite o número de uma versão para um texto diferente.

## Barra de leitura

[retomar.js](retomar.js) guarda na página aberta o trecho visível e o deslocamento ao usar **Topo**, inclusive pelo atalho do rodapé. A volta preserva o endereço e as opções do comparador. Em telas de até 850 pixels, a ordem das duas âncoras do HTML define o original e a tradução. Conserve a primeira âncora para o original e preserve os destinos `#pt` e `#en` de links anteriores.

## Gravações e sala de escuta

A edição e a sala usam os mesmos MP3. Mantenha só as cópias autorizadas em `audio/` na pasta do poema. Matrizes, provas, registros de sessão e credenciais ficam fora do Git. O histórico conserva revisões anteriores.

O catálogo público [faixas.json](sala/faixas.json) segue os campos descritos abaixo para a prova local. A montagem lê os MP3 da pasta de cada poema. O número zero indica o original em inglês. As entradas de `tracks` acompanham o seletor da edição. O par `duo` só aparece nas opções da sala. As notas de escuta são comentários de ChatGPT. A voz sintética é da OpenAI. Modelo solicitado `gpt-realtime-2.1`. Build da voz — Não registrado. Modelos de tradução e registros de autoria vêm dos [créditos](../CREDITOS.md).

Edite a interface em [sala](sala/) e confira as correspondências em [ingles.json](sala/ingles.json). Regenere a estante, os poemas e `escuta/index.html` com `montar.py`. Confira os destinos com `python3 -B oficina/verificar.py` e os testes da sala indicados abaixo. Para distribuir uma cópia offline, mantenha a árvore de pastas. O navegador só solicita um MP3 ao tocar.

O endereço da sala recebe apenas o poema em `?p=autor/poema` e o idioma. Havendo alternativas, a entrada pública começa com um sorteio. A sala esconde as versões, a duração total, o desenho da onda e as notas. O leitor pode pedir o texto antes de revelar as letras. Quem inspecionar o código de uma página estática pode identificar as gravações. A favorita não sai do navegador e não participa da votação.

## Pronúncia em IPA

Os [léxicos e convenções](pronuncia/README.md) são comuns a todas as leituras. Ao incluir um vocábulo, confira o contexto, os homógrafos, a posição da tônica e a língua. Em `pt.tsv` ou `en.tsv`, use uma palavra minúscula, uma tabulação e a transcrição sem barras. Preserve o apóstrofo simples nos verbetes. A montagem recusa entradas ausentes ou repetidas e mantém a separação em estrofes e versos. [fonetica.py](fonetica.py) aplica as variantes de contexto e [comparar.py](comparar.py) incorpora o resultado ao arquivo de cada leitura em `data-ipa`.

[ipa.js](ipa.js) e [ipa.css](ipa.css) atendem às duas vistas. A leitura usa `?ipa=1` e o comparador usa a letra final `i` nas opções do fragmento. As duas escolhas são independentes. A impressão mantém só os versos. Ao verificar, inclua *The Builders*, que tem recuos alternados e inverte a direção da tradução.

## Como são contados os votos

O formulário abre uma *issue* preenchida. Não envia dados em segundo plano. O leitor confere e publica pelo GitHub. O navegador guarda cada seleção local por poema e edição. O botão de limpar só apaga a seleção nesse navegador.

Para conferir uma média, abra as [conversas públicas](https://github.com/git-poetic/verse-control/issues?q=is%3Aissue). O título começa com “Voto · ” seguido do título do original, como em “Voto · Cisnes”. A última linha identifica a pasta do poema. Os campos válidos são “Poema: 1/5” a “Poema: 5/5”, “Tradução vN: 1/5” a “Tradução vN: 5/5” e “Favorita: vN”, com um número de versão conhecido. É possível preencher só um item.

Para cada item, conta a *issue* válida de maior número por conta de usuário, aberta ou encerrada. A média do original acompanha o poema. A média da tradução se refere à edição publicada. A preferência compara as versões arquivadas. A contagem pública não identifica uma pessoa por trás de várias contas e não é vinculante.

O site lê as [issues](https://docs.github.com/en/rest/issues/issues#list-repository-issues) e as [propostas](https://docs.github.com/en/rest/pulls/pulls) públicas sem credenciais. O link de votação usa os [campos de URL do GitHub](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/creating-an-issue#creating-an-issue-from-a-url-query). Pode haver demora de atualização. Se faltar rede, a API limitar o acesso ou uma listagem passar de dez páginas de cem resultados, a oficina avisa em vez de apresentar totais parciais. Se o acervo crescer além disso, reveja a apuração antes de elevar os limites.

Montagem, explicações e fichas iniciais preparadas com assistência de IA. A interpretação e a nota são propostas de leitura abertas à crítica.

## Sala de escuta local

A partir da raiz, use Python 3.9 ou superior. O comando produz um único HTML com os MP3 incorporados. Mantenha o manifesto, o áudio e a página gerada fora do repositório. A montagem do Pages continua independente.

```sh
python3 -B oficina/escutar.py ../escuta/manifesto.json ../Ouvir.html
```

O manifesto é uma lista em UTF-8. Para cada poema, forneça `slug` (chave de `BOOKS`), `question` (pergunta que não identifique a versão), `note` (nota de escuta), `source` (crédito da voz e revisão do texto) e `tracks`. Esta última lista deve conter uma entrada para cada tradução em inglês em ordem de leitura. Para um original inglês, use uma única entrada de número zero. O programa extrai versos, rótulos, pronúncia de referência e créditos dos textos da oficina. Não use as letras de um sorteio como identificadores.

Cada entrada tem os campos abaixo.

| Campo | Conteúdo |
|---|---|
| `n` | Número permanente ou zero para o original |
| `file` | Nome simples de um MP3 ao lado do manifesto, sem caminhos ou links simbólicos |
| `seconds` | Duração em segundos, sem arredondar para o segundo inteiro |
| `times` | Início de cada verso em segundos, começando em zero e em ordem crescente |
| `wave` | Amplitudes de janelas iguais ao longo da faixa, inteiros de 0 a 100 |
| `note` | Nota opcional da tomada, como o registro de uma edição |

Se houver um segundo par para comparar pausas, inclua `duo` com duas entradas de números diferentes e `duoNote` com a descrição do ajuste. As duas leituras devem ter a mesma duração e o mesmo início de cada estrofe. Os tempos de cada verso podem diferir.

Antes de distribuir uma prova, confira o som, as emendas e a correspondência entre MP3 e texto. O programa valida a estrutura, não a dicção. O modo às cegas oculta os rótulos na interface, mas o arquivo contém todas as versões. A marca de favorita é local. Nenhum voto é enviado. Uma prévia pode conter material ainda sem autorização de publicação.

Teste com `python3 -B oficina/testar_sala.py` e `node --check oficina/sala/leitor.js`. No navegador, confira telas estreitas, troca de poema e versão, estrofes, retomada, repetição, sequência e revelação das letras. Verifique que o arquivo toca sem rede e só inicia a reprodução após uma ação do leitor.
