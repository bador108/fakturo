import { createNavigation } from 'next-intl/navigation'
import { routing } from './routing'

// Náhrada za next/link a next/navigation: odkazy a přesměrování drží aktuální jazyk v adrese.
export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation(routing)
