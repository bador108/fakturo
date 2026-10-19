const taglines: Record<string, string> = {
  cs: 'Méně práce. Více času.',
  en: 'Less paperwork. More time.',
  de: 'Weniger Aufwand. Mehr Zeit.',
  sk: 'Menej práce. Viac času.',
  fr: 'Moins de tâches. Plus de temps.',
  es: 'Menos trabajo. Más tiempo.',
  it: 'Meno lavoro. Più tempo.',
  pl: 'Mniej pracy. Więcej czasu.',
  nl: 'Minder werk. Meer tijd.',
  pt: 'Menos trabalho. Mais tempo.',
}

export function launchTagline(locale: string): string {
  return taglines[locale] ?? taglines.cs
}
