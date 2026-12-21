# Como participar · How to contribute

[Voltar aos poemas](https://git-poetic.github.io/verse-control/) · [Sugerir um verso ou uma crítica](https://github.com/git-poetic/verse-control/issues/new?template=verse.yml) · [Sugerir outro poema](https://github.com/git-poetic/verse-control/issues/new?template=poem.yml)

## Basta uma palavra

Pode escrever em português ou inglês. Abra um dos formulários acima, entre no GitHub, dê um título à sugestão e escreva o que percebeu. Ao confirmar o envio, você abre uma **issue**, uma conversa pública. Não precisa editar arquivos nem trazer uma solução.

> *Visão*, verso 1. Em “raced my way”, o cavaleiro vem em minha direção. E se usássemos “past” para que ele passasse por mim? O que aconteceria com a rima de “sway”?

Gosto pessoal também vale. Se quiser propor uma leitura de todo o poema, indique “explicação” no campo do verso. Se encontrou um erro de transcrição, cite a fonte. Para indicar um poema novo, bastam título e autor. Um link para a obra ajuda.

Se leu em voz alta, conte em que palavra respirou e se a rima chegou a quem ouviu. Uma quebra de verso pode dar impulso à frase ou pedir ensaio. Os dois casos interessam. Para sugerir um [tema](TEMAS.md), aponte um verso que ajude a enxergá-lo.

## Como o voto entra na conta

Escolha as estrelas ou a versão favorita na página do poema. Para participar da contagem pública, use **Publicar no GitHub** e confirme a criação da *issue* sem mudar os campos preenchidos. Seu nome de usuário e seu voto ficarão visíveis.

Mudou de ideia? Envie outro voto. Vale o último voto válido por conta em cada item. Encerrar a conversa não apaga o voto. A [avaliação da oficina](AVALIACAO.md) segue critérios próprios e pode ser questionada pelo mesmo formulário de crítica.

## Quem decide o que será publicado?

Um leitor ou agente prepara a mudança em uma cópia de trabalho. Ao pedir que ela seja incorporada à edição, abre uma **proposta de revisão**, chamada *pull request* ou **PR**. Na oficina, leia os trechos comparados, o que se ganha e o que se perde. O *diff* mostra exatamente o que saiu e o que entrou.

Para publicar um novo poema, uma tradução, uma interpretação, uma revisão de texto ou uma mudança de critério, a decisão é do **mantenedor humano**. Basta uma ação:

- incorporar pessoalmente a proposta no GitHub, pelo botão **Merge**; ou
- responder ao agente com `aprovo #N em SHA`, usando o número da proposta e o identificador da versão que o agente apresentar.

O agente confere se a versão ainda é a mesma antes de incorporar a mudança. Se ela mudou, mostra a diferença e pede nova decisão. Votos e comentários são recomendações. Usar a conta do mantenedor não autoriza um agente a aprovar a própria proposta. Ajustes técnicos de site já delegados podem seguir sem essa etapa, desde que não mudem a edição.

## Para quem quer editar os arquivos

Abra uma proposta por decisão. Exemplo de título: `visao: recuperar o movimento de “passar”`. Mostre o trecho atual e a alternativa. Leia em voz alta, se puder. Explique o efeito no som, no sentido ou na imagem.

| Quero mudar… | Onde trabalhar na pasta do poema |
|---|---|
| Uma variante para discussão | Registre-a em `alternatives.md` sem alterar a edição publicada. |
| A tradução em vigor | Preserve a versão anterior em `alternatives.md`. Atualize `translation.md` e `bilingual.html` juntos. Explique a escolha em `commentary.md` e reveja `avaliacao.md`. |
| A explicação do poema | Edite `explicacao/README.md`. Mostre ao leitor o verso em que sua interpretação se apoia. |
| A nota da oficina | Indique o critério e os versos em `avaliacao.md`. Para mudar a regra, proponha uma revisão de [AVALIACAO.md](AVALIACAO.md). |
| A leitura em voz alta | Em `avaliacao.md`, separe a sugestão de declamação do relato de quem fez a experiência. Não muda a nota. |
| Um tema | Na tabela de [TEMAS.md](TEMAS.md), associe o poema ao tema e proponha uma pista de leitura. |
| Os créditos | Acrescente cada nova versão em [CREDITOS.md](CREDITOS.md). Registre modelo e build quando documentados, com a respectiva fonte. |

Para atualizar as páginas depois de editar a explicação, a nota ou os arquivos de apresentação, rode `python3 oficina/montar.py` e depois `python3 oficina/montar.py --check` na raiz do projeto. Consulte o [guia técnico](oficina/README.md).

Indique os créditos desejados e eventual assistência de IA. Confirme que pode compartilhar seu material sob as [licenças do projeto](LICENSE.md). Para incluir uma nova obra, documente a fonte e a permissão de uso ou o domínio público. Mantenha conversas privadas e dados de terceiros fora do repositório. [Instruções para agentes](AGENTS.md).

## English

Use either form above to comment on a line or suggest a poem. You can rate the original and translation separately and pick a favourite version on the reading page. Confirm the pre-filled GitHub issue to make your vote public. Only the latest valid vote per account and item counts, including votes in closed issues.

For edits, open one pull request per decision. Preserve the old reading, show what changes and explain the trade-off. Cite sources, give credit and disclose AI assistance. Submit only material you can share under the [project licences](LICENSE.md). The human maintainer decides whether to publish editorial changes.
