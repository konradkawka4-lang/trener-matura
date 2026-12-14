import katex from 'katex'
import { Fragment } from 'react'

type Segment = { type: 'text' | 'math'; value: string }

function splitMath(text: string): Segment[] {
  const segments: Segment[] = []
  const pattern = /\$([^$]+)\$/g
  let lastIndex = 0
  for (const match of text.matchAll(pattern)) {
    const start = match.index ?? 0
    if (start > lastIndex) segments.push({ type: 'text', value: text.slice(lastIndex, start) })
    segments.push({ type: 'math', value: match[1] })
    lastIndex = start + match[0].length
  }
  if (lastIndex < text.length) segments.push({ type: 'text', value: text.slice(lastIndex) })
  return segments
}

export function MathText({ text }: { text: string }) {
  return (
    <>
      {splitMath(text).map((segment, index) =>
        segment.type === 'text' ? (
          <Fragment key={index}>{segment.value}</Fragment>
        ) : (
          <span
            key={index}
            // KaTeX escapes its input and runs with trust disabled, so the generated markup is safe.
            dangerouslySetInnerHTML={{
              __html: katex.renderToString(segment.value, { throwOnError: false, strict: 'ignore', trust: false }),
            }}
          />
        ),
      )}
    </>
  )
}
