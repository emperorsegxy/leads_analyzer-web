import type { Color, LeadDetails } from '#shared/contract'
import type { IconName } from './icons'

export type DetailName = keyof LeadDetails
interface Field { name: DetailName, label: string, icon: IconName, color: Color, type?: string, placeholder?: string, wide?: boolean }

export const mainFields: Field[] = [
  { name: 'company', label: 'Company', icon: 'home', color: 'blue', placeholder: 'Lumeva Homes' },
  { name: 'website', label: 'Website', icon: 'globe', color: 'cyan', placeholder: 'lumevahomes.example' },
  { name: 'contactName', label: 'Contact name', icon: 'person', color: 'pink', placeholder: 'Adaeze Bello' },
  { name: 'contactTitle', label: 'Job title', icon: 'badge', color: 'violet', placeholder: 'Managing Director' },
  { name: 'contactEmail', label: 'Contact email', icon: 'mail', color: 'green', type: 'email', placeholder: 'adaeze@lumevahomes.example', wide: true },
]
export const moreFields: Field[] = [
  { name: 'industry', label: 'Industry', icon: 'bag', color: 'blue', placeholder: 'Real estate' },
  { name: 'location', label: 'Location', icon: 'pin', color: 'coral', placeholder: 'Lagos, Nigeria' },
  { name: 'employees', label: 'Employees', icon: 'people', color: 'violet', placeholder: '11 to 50' },
  { name: 'revenue', label: 'Yearly revenue', icon: 'coin', color: 'green', placeholder: 'Leave blank if unsure' },
  { name: 'notes', label: 'Anything else', icon: 'note', color: 'amber', placeholder: 'How you know them, or what to look for', wide: true },
]
export const emptyDetails = (): LeadDetails => ({ company: '', website: '', contactName: '', contactTitle: '', contactEmail: '', industry: '', location: '', employees: '', revenue: '', notes: '' })
