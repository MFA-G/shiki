import { codeToHtml } from 'shiki'
import { describe, expect, it } from 'vitest'
import {
  createCommentNotationTransformer,
  transformerNotationDiff,
  transformerNotationErrorLevel,
  transformerNotationFocus,
  transformerNotationHighlight,
  transformerNotationMap,
  transformerNotationWordHighlight,
  transformerRemoveLineBreak,
} from '../src'

function getLines(html: string): { className: string, content: string }[] {
  return [
    ...html.matchAll(/<span class="line([^"]*)">([\s\S]*?)<\/span>(?=\n|<span class="line|<\/code>)/g),
  ].map(match => ({
    className: match[1].trim(),
    content: match[2],
  }))
}

describe('notation transformers removeEmptyLines option', () => {
  it('removes empty annotated lines by default', async () => {
    const html = await codeToHtml(`hello.world() // [!code highlight]\n// [!code highlight]`, {
      lang: 'js',
      theme: 'github-dark',
      transformers: [
        transformerNotationHighlight(),
      ],
    })

    const lines = getLines(html)
    expect(lines).toHaveLength(1)
    expect(lines[0].className).toBe('highlighted')
  })

  it('preserves empty annotated lines when removeEmptyLines is false', async () => {
    const html = await codeToHtml(`hello.world() // [!code highlight]\n// [!code highlight]`, {
      lang: 'js',
      theme: 'github-dark',
      transformers: [
        transformerNotationHighlight({ removeEmptyLines: false }),
      ],
    })

    const lines = getLines(html)
    expect(lines).toHaveLength(2)
    expect(lines[0].className).toBe('highlighted')
    expect(lines[1].className).toBe('highlighted')
    expect(lines[1].content).toBe('')
    expect(html).not.toContain('[!code')
  })

  it('preserves starting empty line for multi-line range notations', async () => {
    const html = await codeToHtml(`// [!code highlight:2]\nfoo()\nbar()`, {
      lang: 'js',
      theme: 'github-dark',
      transformers: [
        transformerNotationHighlight({ removeEmptyLines: false }),
        transformerRemoveLineBreak(),
      ],
    })

    const lines = getLines(html)
    expect(lines).toHaveLength(3)
    expect(lines[0].className).toBe('highlighted')
    expect(lines[0].content).toBe('')
    expect(lines[1].className).toBe('highlighted')
    expect(lines[1].content).toContain('foo')
    expect(lines[2].className).toBe('')
    expect(lines[2].content).toContain('bar')
  })

  it('works with matchAlgorithm v1 when removeEmptyLines is false', async () => {
    const html = await codeToHtml(`hello.world() // [!code highlight]\n// [!code highlight]`, {
      lang: 'js',
      theme: 'github-dark',
      transformers: [
        transformerNotationHighlight({ matchAlgorithm: 'v1', removeEmptyLines: false }),
      ],
    })

    const lines = getLines(html)
    expect(lines).toHaveLength(2)
    expect(lines[0].className).toBe('highlighted')
    expect(lines[1].className).toBe('highlighted')
    expect(lines[1].content).toBe('')
  })

  it('preserves blank added and removed lines in transformerNotationDiff', async () => {
    const html = await codeToHtml(`const a = 1 // [!code ++]\n// [!code ++]\nconst b = 2`, {
      lang: 'js',
      theme: 'github-dark',
      transformers: [
        transformerNotationDiff({ removeEmptyLines: false }),
      ],
    })

    const lines = getLines(html)
    expect(lines).toHaveLength(3)
    expect(lines[0].className).toBe('diff add')
    expect(lines[1].className).toBe('diff add')
    expect(lines[1].content).toBe('')
    expect(lines[2].className).toBe('')
    expect(lines[2].content).toContain('const')
  })

  it('handles multi-token comment themes like rose-pine when removeEmptyLines is false', async () => {
    const html = await codeToHtml(`const a = 1\n// [!code ++]\nconst b = 2`, {
      lang: 'ts',
      theme: 'rose-pine',
      transformers: [
        transformerNotationDiff({ removeEmptyLines: false }),
      ],
    })

    const lines = getLines(html)
    expect(lines).toHaveLength(3)
    expect(lines[0].className).toBe('')
    expect(lines[1].className).toBe('diff add')
    expect(lines[1].content).toBe('')
    expect(lines[2].className).toBe('')
    expect(html).not.toContain('//')
    expect(html).not.toContain('[!code')
  })

  it('preserves indented, block, and HTML standalone notation lines when removeEmptyLines is false', async () => {
    const jsHtml = await codeToHtml(`function foo() {\n  // [!code highlight]\n  return 1\n}`, {
      lang: 'js',
      theme: 'github-dark',
      transformers: [
        transformerNotationHighlight({ removeEmptyLines: false }),
      ],
    })
    const jsLines = getLines(jsHtml)
    expect(jsLines).toHaveLength(4)
    expect(jsLines[1].className).toBe('highlighted')
    expect(jsLines[1].content).toBe('')
    expect(jsLines[2].className).toBe('')

    const cssHtml = await codeToHtml(`/* [!code highlight] */\n.a {}`, {
      lang: 'css',
      theme: 'github-dark',
      transformers: [
        transformerNotationHighlight({ removeEmptyLines: false }),
      ],
    })
    const cssLines = getLines(cssHtml)
    expect(cssLines).toHaveLength(2)
    expect(cssLines[0].className).toBe('highlighted')
    expect(cssLines[0].content).toBe('')
    expect(cssLines[1].className).toBe('')

    const htmlOut = await codeToHtml(`<!-- [!code highlight] -->\n<div />`, {
      lang: 'html',
      theme: 'github-dark',
      transformers: [
        transformerNotationHighlight({ removeEmptyLines: false }),
      ],
    })
    const htmlLines = getLines(htmlOut)
    expect(htmlLines).toHaveLength(2)
    expect(htmlLines[0].className).toBe('highlighted')
    expect(htmlLines[0].content).toBe('')
    expect(htmlLines[1].className).toBe('')
  })

  it('preserves empty annotated JSX comment lines when removeEmptyLines is false', async () => {
    const html = await codeToHtml(`<div>\n  {/* [!code highlight] */}\n  <span>hello</span>\n</div>`, {
      lang: 'jsx',
      theme: 'github-dark',
      transformers: [
        transformerNotationHighlight({ removeEmptyLines: false }),
      ],
    })

    const lines = getLines(html)
    expect(lines).toHaveLength(4)
    expect(lines[1].className).toBe('highlighted')
    expect(lines[1].content).toBe('')
    expect(lines[2].className).toBe('')
    expect(html).not.toContain('[!code')
  })

  it('supports combined notation transformers on the same empty line', async () => {
    const html = await codeToHtml(`// [!code ++] [!code focus]\nbar`, {
      lang: 'ts',
      theme: 'rose-pine',
      transformers: [
        transformerNotationDiff({ removeEmptyLines: false }),
        transformerNotationFocus({ removeEmptyLines: false }),
      ],
    })

    const lines = getLines(html)
    expect(lines).toHaveLength(2)
    expect(lines[0].className).toContain('diff add')
    expect(lines[0].className).toContain('focused')
    expect(lines[0].content).toBe('')
    expect(lines[1].className).toBe('')
    expect(lines[1].content).toContain('bar')
  })

  it('forwards removeEmptyLines across error-level, map, word-highlight, and custom transformers', async () => {
    const errorHtml = await codeToHtml(`// [!code error]\nok`, {
      lang: 'js',
      theme: 'github-dark',
      transformers: [
        transformerNotationErrorLevel({ removeEmptyLines: false }),
      ],
    })
    const errorLines = getLines(errorHtml)
    expect(errorLines).toHaveLength(2)
    expect(errorLines[0].className).toContain('error')
    expect(errorLines[0].content).toBe('')
    expect(errorLines[1].className).toBe('')

    const mapHtml = await codeToHtml(`// [!code custom]\nok`, {
      lang: 'js',
      theme: 'github-dark',
      transformers: [
        transformerNotationMap({
          classMap: { custom: 'custom-class' },
          removeEmptyLines: false,
        }),
      ],
    })
    const mapLines = getLines(mapHtml)
    expect(mapLines).toHaveLength(2)
    expect(mapLines[0].className).toBe('custom-class')
    expect(mapLines[0].content).toBe('')
    expect(mapLines[1].className).toBe('')

    const wordHtml = await codeToHtml(`// [!code word:Hello]\nconst msg = 'Hello'`, {
      lang: 'js',
      theme: 'github-dark',
      transformers: [
        transformerNotationWordHighlight({ removeEmptyLines: false }),
      ],
    })
    const wordLines = getLines(wordHtml)
    expect(wordLines).toHaveLength(2)
    expect(wordLines[0].content).toBe('')
    expect(wordLines[1].content).toContain('highlighted-word')

    const customTransformer = createCommentNotationTransformer(
      'custom-preserve',
      /\s*@keep/,
      function (_match, _line, _comment, lines, index) {
        this.addClassToHast(lines[index], 'kept')
        return true
      },
      { matchAlgorithm: 'v3', removeEmptyLines: false },
    )
    const customHtml = await codeToHtml(`// @keep\nnext`, {
      lang: 'js',
      theme: 'github-dark',
      transformers: [customTransformer],
    })
    const customLines = getLines(customHtml)
    expect(customLines).toHaveLength(2)
    expect(customLines[0].className).toBe('kept')
    expect(customLines[0].content).toBe('')
    expect(customLines[1].className).toBe('')
  })
})
