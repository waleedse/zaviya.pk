import { LpgPricePage, lpgMetadata } from '@/components/data/LpgPricePage'
import { getApplianceBySlug } from '@/lib/appliances/queries'
import { englishOnly } from '@/lib/english-only'
import { parseLocale } from '@/lib/locale'
import { LPG_PATH } from '@/lib/lpg-price'

export const revalidate = 1800

export async function generateStaticParams() {
  return []
}

const market = () => getApplianceBySlug('lpg-cylinder-price')

export async function generateMetadata() {
  return lpgMetadata(await market())
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  englishOnly(parseLocale((await params).locale), LPG_PATH)
  return <LpgPricePage market={await market()} />
}
