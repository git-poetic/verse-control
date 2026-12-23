[PT · Português](CONTRIBUTING.md)　/　**EN · English**

# Contributing to Verse Control

[Read the poems](https://git-poetic.github.io/verse-control/?lang=en) · [Reader’s guide](README.en.md) · [Comment on a line](https://github.com/git-poetic/verse-control/issues/new?template=verse.yml) · [Offer a translation](https://github.com/git-poetic/verse-control/issues/new?template=translation.yml) · [Suggest a poem](https://github.com/git-poetic/verse-control/issues/new?template=poem.yml)

## Start with one word

Write in English or Portuguese. Choose a form, sign in to GitHub and describe what you noticed. Submitting the form starts a public conversation called an *issue*. A question is enough.

> *Vision*, line 1. In “raced my way” the rider comes towards me. Could we use “past” to make him pass me? What happens to the rhyme with “sway”?

Tell us what you like. For a reading of the whole poem, enter “interpretation” in the line field. If you spot a transcription error, cite the source. To suggest a new poem, give its title and author, with a link if possible.

If you read aloud, where did you take a breath? Could your listener hear the rhyme? Did a line break carry the sentence along, or did you have to rehearse it? To suggest a [theme](TEMAS.md), point to a line that brought it to mind.

## Offer a translation

Use the [translation form](https://github.com/git-poetic/verse-control/issues/new?template=translation.yml) for a line, a stanza or a whole poem. Start from the original or tell us which version you used. What changed when you read it aloud?

Indicate whether the translation is human, AI-assisted or AI-generated. Give your preferred name or pseudonym. If you used AI, include the tool and any model and build you can document. Check the [licences](LICENSE.md) before sharing. Each reading that joins the collection keeps its own number and credits. The featured edition can change.

## How voting works

Choose your ratings and favourite version on the reading page. To have a public vote counted, select **Publish on GitHub** and submit the pre-filled issue without changing the fields. Your username and vote will be visible.

Changed your mind? Vote again. For each item, the last valid vote from your account counts. Closing the issue leaves the vote in the tally. The [workshop assessment](AVALIACAO.en.md) has its own criteria. You can question it using the same feedback form.

## Who decides?

A contributor or an agent prepares a change in a working copy and opens a pull request (PR). Read the comparison, the gains and the losses. The *diff* shows what would be added or removed.

The human maintainer decides on new poems, translations, interpretations, revisions and scoring rules. The maintainer can merge the proposal on GitHub or instruct the agent using `aprovo #N em SHA`, with the PR number and full commit identifier supplied by the agent. The agent checks that the revision is unchanged. A new revision requires a fresh decision.

Votes and comments are recommendations. An agent using the maintainer’s account cannot approve its own work. Previously delegated technical changes may proceed separately within their scope.

## Editing the files

Open one PR per decision. A title such as *Vision — can we hear the rider pass?* will do. Quote the relevant lines side by side and explain what happens to the sound, sense or image.

| What you want to change | Where to work |
|---|---|
| A variant for discussion | Record it in `alternatives.md` while keeping the published reading. |
| The featured translation | Archive the existing version. Update `translation.md` and `bilingual.html` together. Explain your choices in `commentary.md` and review `avaliacao.md`. |
| An interpretation | Edit `explicacao/README.md`, pointing readers to the line that supports it. |
| A score | Give the criterion and the lines in `avaliacao.md` and `avaliacao.en.md`. Propose changes to the rubric separately in [the ten checks](AVALIACAO.en.md). |
| Reading aloud | In both assessment files, distinguish a suggestion from an actual reading. This carries no points. |
| A theme | Add the poem and a reading prompt in both languages to [TEMAS.md](TEMAS.md). |
| Credits | Record every new version in [CREDITOS.md](CREDITOS.md), with sources for the model and build when known. |

From the project root, run `python3 oficina/montar.py` followed by `python3 oficina/montar.py --check`. See the [technical guide in Portuguese](oficina/README.md) and [editorial instructions in English](AGENTS.md).

Give credit and disclose AI assistance. Confirm that you may share your material under the [project licences](LICENSE.md). For a new work, document its source and permission or public-domain status. Keep private conversations and third-party personal information out of the repository.
