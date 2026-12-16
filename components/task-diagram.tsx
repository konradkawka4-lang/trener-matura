function sanitizeSvg(raw: string): string | null {
  const trimmed = raw.trim()
  if (!trimmed || !/<svg[\s>]/i.test(trimmed)) return null

  return trimmed
    .replace(/<script\b[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject\b[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|xlink:href)\s*=\s*(["'])\s*javascript:[\s\S]*?\2/gi, '')
}

type TaskDiagramProps = {
  svg?: string | null
}

/** Renders an optional task SVG diagram inside a responsive white card frame. */
export function TaskDiagram({ svg }: TaskDiagramProps) {
  if (!svg) return null
  const safeSvg = sanitizeSvg(svg)
  if (!safeSvg) return null

  return (
    <figure className="flex w-full items-center justify-center overflow-hidden rounded-lg border bg-white p-4">
      <div
        className="flex max-w-full justify-center [&_svg]:block [&_svg]:h-auto [&_svg]:max-h-80 [&_svg]:max-w-full"
        // SVG content is sanitized above to strip scripts, foreignObject, and inline event handlers.
        dangerouslySetInnerHTML={{ __html: safeSvg }}
      />
    </figure>
  )
}
