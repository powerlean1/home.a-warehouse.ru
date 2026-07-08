function getGreetingPrefix(date = new Date()): string {
  const hour = date.getHours()

  if (hour >= 5 && hour < 12) return 'Доброе утро'
  if (hour >= 12 && hour < 18) return 'Добрый день'
  return 'Добрый вечер'
}

export function formatWarehouseCountLines(count: number): { prefix: string; suffix: string } {
  if (count === 0) {
    return { prefix: 'У вас сейчас', suffix: 'нет склада' }
  }

  const mod10 = count % 10
  const mod100 = count % 100

  if (mod10 === 1 && mod100 !== 11) {
    return { prefix: 'У вас сейчас', suffix: `${count} склад` }
  }

  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) {
    return { prefix: 'У вас сейчас', suffix: `${count} склада` }
  }

  return { prefix: 'У вас сейчас', suffix: `${count} складов` }
}

export function buildHomeGreeting(name: string, date = new Date()): string {
  const firstName = name.trim().split(/\s+/)[0] || name
  return `${getGreetingPrefix(date)}, ${firstName}!`
}
