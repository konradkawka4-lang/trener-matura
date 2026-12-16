import { buttonVariants } from '@/components/ui/button'

export const CKE_FORMULAS_URL =
  'https://cke.gov.pl/images/_EGZAMIN_MATURALNY_OD_2023/Informatory/2024/Wybrane_wzory_matematyczne_EM2025.pdf'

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
