import { LetterRoute, letterMetadata } from '@/components/names/routes'

export const revalidate = 86400
export async function generateStaticParams() {
  return []
}
export const generateMetadata = letterMetadata('girl')
export default LetterRoute('girl')
