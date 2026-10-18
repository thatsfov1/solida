// Apollo's ServerError message for any non-2xx response is the opaque
// "Response not successful: Received status code 409"; the actual reason is
// in the JSON body (`{"errors":[{"message":"..."}]}`), which Apollo keeps on
// `bodyText`. This surfaces that reason when the error carries one.
export function describeSubgraphError(error: unknown): string | undefined {
  if (!(error instanceof Error)) return undefined

  const { statusCode, bodyText } = error as Error & { statusCode?: unknown; bodyText?: unknown }
  if (typeof statusCode !== 'number') return error.message

  let reason: string | undefined
  if (typeof bodyText === 'string') {
    try {
      const body: unknown = JSON.parse(bodyText)
      const first = (body as { errors?: Array<{ message?: unknown }> })?.errors?.[0]?.message
      if (typeof first === 'string' && first.trim() !== '') reason = first.trim()
    } catch {
      // Non-JSON body: fall through to the status-code-only message.
    }
  }

  return reason
    ? `Subgraph request failed (${statusCode}): ${reason}`
    : `Subgraph request failed (${statusCode}).`
}
