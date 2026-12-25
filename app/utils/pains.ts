import type { Color } from '#shared/contract'
import type { IconName } from './icons'

/** Each pain keeps the same colour and icon on the Pains and Rank screens. */
const looks: { color: Color, icon: IconName }[] = [
  { color: 'coral', icon: 'match' }, { color: 'blue', icon: 'mail' }, { color: 'amber', icon: 'clock' },
  { color: 'violet', icon: 'search' }, { color: 'cyan', icon: 'flag' }, { color: 'pink', icon: 'person' }, { color: 'green', icon: 'globe' },
]
export const painLook = (index: number) => looks[Math.max(0, index) % looks.length]!
