import { PetrolHistoryPage, petrolHistoryMetadata } from '@/components/data/PetrolHistoryPage'
import { englishOnly } from '@/lib/english-only'
import { parseLocale } from '@/lib/locale'
import { rateFamilyByKey, rateHistoryPath } from '@/lib/rate-history'
import { getFuelChanges, getRateDays } from '@/lib/rate-history-data'

export const revalidate = 600

export async function generateStaticParams() {
  return []
}

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata() {
  return petrolHistoryMetadata(await getFuelChanges())
}

export default async function Page({ params }: Props) {
  const family = rateFamilyByKey('petrol')
  englishOnly(parseLocale((await params).locale), rateHistoryPath(family))
  const [changes, days] = await Promise.all([getFuelChanges(), getRateDays(family)])
  return <PetrolHistoryPage changes={changes} days={days} />
}
