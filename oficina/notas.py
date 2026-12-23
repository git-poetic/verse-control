"""Render the small Markdown subset used by the workshop's translation notes."""
from html import escape
import re
from urllib.parse import quote


def commentary(markdown, folder, repository, github, inline):
    title, *blocks = markdown.split('\n\n')
    # The standalone file has a navigation bar. The reading page has its own.
    if blocks and blocks[0].startswith('[Original](original.md) · '):
        blocks.pop(0)

    def address(target):
        if target.startswith(('https://', 'http://')):
            return target
        path = (folder / target).resolve()
        relative = path.relative_to(repository)
        if not path.is_file() or path.suffix != '.md':
            raise ValueError(f'{folder}/commentary.md: link desconhecido: {target}')
        if target == 'original.md':
            return '#top'
        if path.name == 'original.md' and (path.parent / 'bilingual.html').is_file():
            return target.removesuffix('original.md') + 'bilingual.html'
        version = re.fullmatch(r'versoes/(\d+)\.md', target)
        if version:
            return f'?v={int(version[1])}#top'
        return f'{github}/blob/main/{quote(relative.as_posix())}'

    def rich(line):
        # Format the text and link labels separately, never the URL or HTML.
        parts = []
        start = 0
        for link in re.finditer(r'\[([^\]]+)\]\(([^()\s]+)\)', line):
            parts.append(inline(line[start:link.start()]))
            url = escape(address(link[2]))
            parts.append(f'<a href="{url}">{inline(link[1])}</a>')
            start = link.end()
        return ''.join(parts) + inline(line[start:])

    def table(block):
        header, rule, *rows = [[cell.strip() for cell in line.strip('|').split('|')]
                               for line in block.splitlines()]
        if (not all(re.fullmatch(':?-{3,}:?', col) for col in rule)
                or any(len(row) != len(header) for row in [rule, *rows])):
            raise ValueError(f'{folder}/commentary.md: tabela irregular')
        headings = ''.join(f'<th scope="col">{rich(cell)}</th>' for cell in header)
        body = []
        for row in rows:
            cells = ''.join(f'<td>{rich(cell)}</td>' for cell in row[1:])
            body.append(f'<tr><th scope="row">{rich(row[0])}</th>{cells}</tr>')
        return ('<div class="witnesses" tabindex="0" role="region" aria-label="Variantes do texto">'
                f'<table><thead><tr>{headings}</tr></thead><tbody>{"".join(body)}</tbody></table></div>')

    result = []
    english = ''
    for block in blocks:
        if block.startswith('## '):
            result.append(f'<h4>{rich(block[3:])}</h4>')
        elif block.startswith('|'):
            result.append(table(block))
        elif block.startswith('> '):
            lines = [rich(line.removeprefix('> ').rstrip()) for line in block.splitlines()]
            result.append(f'<blockquote>{"<br>".join(lines)}</blockquote>')
        elif block.startswith(('*English note.*', '*Editorial note.*')):
            english += f'<p>{rich(block.split(".*", 1)[1].strip())}</p>'
        else:
            result.append(f'<p>{rich(block)}</p>')
    return escape(title.removeprefix('# ')), '\n'.join(result), english
