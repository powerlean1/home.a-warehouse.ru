const PARAM_TAG_PREFIX = 'param:'

export function getItemParameters(tags?: string[]): [string, string, string] {
  const values: [string, string, string] = ['', '', '']

  for (const tag of tags ?? []) {
    if (!tag.startsWith(PARAM_TAG_PREFIX)) continue
    const match = tag.match(/^param:([123]):([\s\S]*)$/)
    if (!match) continue
    values[Number(match[1]) - 1] = match[2]
  }

  return values
}

export function setItemParameters(
  params: [string, string, string],
  tags?: string[],
): string[] {
  const preserved = (tags ?? []).filter((tag) => !tag.startsWith(PARAM_TAG_PREFIX))
  const parameterTags = params.map((value, index) => `${PARAM_TAG_PREFIX}${index + 1}:${value}`)

  return [...preserved, ...parameterTags]
}
