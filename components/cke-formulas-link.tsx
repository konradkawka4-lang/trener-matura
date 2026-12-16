import { buttonVariants } from '@/components/ui/button'

export const CKE_FORMULAS_URL = '/wzory-cke.pdf'

/** Opens the official CKE math formula sheet PDF in a new tab. */
export function CkeFormulasLink() {
  return (
    <a
      href={CKE_FORMULAS_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={buttonVariants({ variant: 'outline', size: 'sm' })}
    >
      📐 Wzory CKE
    </a>
  )
}
