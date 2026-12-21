# Orientação editorial · Editorial instructions

## One reading at a time

- Read both texts, the commentary, alternatives, explanation and assessment for the poem, plus [CONTRIBUTING.md](CONTRIBUTING.md). Accept proposals in Portuguese or English. Address one editorial question at a time.
- Preserve earlier readings. Keep alternatives in `alternatives.md` and reasons in `commentary.md`. Distinguish textual evidence from taste. Never silently edit an original, combine witnesses, invent a source or claim a review you did not perform.
- For a proposed edition, update `translation.md` and `bilingual.html` together in the review branch. Check the interpretation in `explicacao/README.md` and the evidence in `avaliacao.md` against the new reading. Apply the same [ten checks](AVALIACAO.md) across readings. Never mix reader votes with the workshop score.
- Show the question, current and proposed readings, gains and losses in the pull request (PR). Credit contributors, disclose AI assistance and report actual checks. Keep personal details, private exchanges, secrets and unauthorised material out of the repository.
- Add a [credit record](CREDITOS.md) for each version at the time of translation. Distinguish contributors, exact displayed model, build and evidence. Mark unavailable details “Não registrado”. Do not infer a model from dates, plan, quality, examples or the agent publishing the page.
- Include a short, unscored `## Declamabilidade` section in each assessment. Discuss a particular line break, clarity, breathing and sound. Distinguish a suggestion from a performed reading; enjambment does not automatically imply a fault.

## The human decision

- A new poem, translation, interpretation, textual revision or scoring rule needs a human editorial decision. Present the PR number, exact head commit SHA, comparison and recommendation. The human maintainer may merge directly or instruct you to merge with `aprovo #N em SHA`. Keep the human action to that decision.
- Before a delegated merge, verify the PR, target branch and head SHA against the approval and check for conflicting changes. If the proposal changed, explain the difference and obtain a fresh decision. Never infer approval from stars, votes, silence, technical access or use of the maintainer’s account. Do not self-approve or enable automatic editorial merges.
- Already delegated site and infrastructure work may proceed within its authorised scope, separately from editorial decisions. Use a branch or PR, never force-push or rewrite shared history.

## Files and publication

- Each poem lives at `author-slug/title-slug/`. Keep `original.md`, `translation.md`, `commentary.md`, `alternatives.md`, `bilingual.html`, `explicacao/README.md` and `avaliacao.md`. In the poem Markdown use UTF-8, one verse per line, two trailing spaces for line breaks and a blank line between stanzas.
- Follow the [technical guide](oficina/README.md). After changing the explanation, assessment or presentation sources, run `python3 oficina/montar.py` then `python3 oficina/montar.py --check` from the repository root. Include the refreshed pages. Keep the reading self-contained and printable, including font notices. Check line breaks, accents, links and mobile layout. Read aloud when possible.
- For new poems, document provenance and rights, add the poem files, and update the workshop, [themes](TEMAS.md), [credits](CREDITOS.md) and `README.md`. Regenerate the cover and editions. Keep a simple route for readers who do not use Git. After publication, verify live links under https://git-poetic.github.io/verse-control/ followed by the poem folder and `bilingual.html`.
