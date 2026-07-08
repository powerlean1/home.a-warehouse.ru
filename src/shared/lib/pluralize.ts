export function pluralizeRu(count: number, one: string, few: string, many: string): string {
  const mod10 = count % 10
  const mod100 = count % 100

  let word: string
  if (mod100 >= 11 && mod100 <= 14) {
    word = many
  } else if (mod10 === 1) {
    word = one
  } else if (mod10 >= 2 && mod10 <= 4) {
    word = few
  } else {
    word = many
  }

  return `${count} ${word}`
}
