import { NameRoute, nameMetadata } from '@/components/names/routes'

export const revalidate = 86400
export async function generateStaticParams() {
  return []
}
export const generateMetadata = nameMetadata
export default NameRoute
