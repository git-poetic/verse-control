# Verificação da edição · Checking the edition

[Guia técnico](README.md) · [Fluxo de verificação](../.github/workflows/verificar.yml) · [Execuções no GitHub](https://github.com/git-poetic/verse-control/actions/workflows/verificar.yml)

O GitHub Actions confere as propostas de revisão e cada atualização de `main`. O resultado aparece em **Checks → Estante e poemas**. A publicação continua a cargo do GitHub Pages. O fluxo tem apenas leitura do conteúdo, não usa segredos e não faz merge nem publica arquivos. Para exigir o resultado antes da integração, o mantenedor pode escolher esse teste nas regras de proteção de `main` depois da primeira execução.

## Repetir localmente

Na raiz do projeto, use Bash, Python 3.9 ou superior e Node.js 22 ou superior. Não há pacotes adicionais. A opção `-B` evita a criação de arquivos de cache do Python.

```bash
(
  set -e
  python3 -B oficina/montar.py --check
  for script in oficina/*.js; do
    node --check "$script"
  done
  python3 -B oficina/verificar.py
  node --test oficina/*.test.cjs
)
```

- Se a montagem listar páginas desatualizadas, rode `python3 oficina/montar.py`, confira o diff e inclua as páginas regeneradas na proposta. Em caso de divergência entre Markdown e os versos impressos no HTML, confira as duas fontes. A montagem não escolhe a redação.
- Se o Node indicar erro de sintaxe, corrija o arquivo em `oficina/` e refaça a montagem.
- O verificador confere a ordem das versões e o destaque, os links da capa e das páginas bilíngues, os destinos de rótulos e controles, os IDs duplicados e os links diretos do Markdown para o site. Confere também se o tema, a versão e a estrofe indicados existem. Trabalha com os arquivos locais, sem consultar destinos externos.

Os testes em Node simulam o painel de propostas e o comparador. Conferem a sequência das versões em cada verso, a volta ao par e o tratamento de estrofes com números de versos diferentes.

A revisão visual, a navegação por teclado, a impressão, o teste das interações em PT e EN e a conferência do site publicado continuam no [roteiro de revisão](README.md). A decisão editorial permanece humana.

## Acessibilidade

O verificador confere os destinos dos atalhos, os idiomas declarados, a presença de alternativas para imagens e a ausência de reprodução automática e de índices de tabulação positivos. A cada mudança de interface, confira também estes percursos em PT e EN.

- Com Tab e Shift+Tab, pule para o conteúdo, compare duas versões, mude a avaliação e volte. O foco deve ficar visível, inclusive junto às barras fixas.
- Na sala, abra a lista de poemas em tela estreita, feche com Esc e confirme a volta do foco. Acompanhe a estrofe pelo texto, avance pelo áudio e revele a edição. Antes de revelar, confira com leitor de tela se os controles identificam as letras sorteadas e preservam o segredo das versões.
- Com 320 pixels CSS de largura ou ampliação de 400% numa janela de 1280 pixels, confira a última estrofe de The Builders, os controles e a comparação por verso. Teste também as cores forçadas e a preferência por menos movimento.

## English

The read-only **Estante e poemas** check runs on pull requests and pushes to `main`. To reproduce it offline, run the Bash commands above from the project root with Python 3.9+ and Node.js 22+. They check generated pages against their sources, JavaScript syntax, version order, the featured edition, local links, comparison targets ID references, the proposal panel and line-by-line comparison.

For stale pages, run `python3 oficina/montar.py`, review the diff and include regenerated HTML in the proposal. Test the interface, printing and live Pages separately. Publication still uses GitHub Pages. A passing check leaves the editorial decision with the maintainer.
