import { GenderRoute, genderMetadata } from '@/components/names/routes'

export const revalidate = 86400
export const generateMetadata = genderMetadata('girl')
export default GenderRoute('girl')
