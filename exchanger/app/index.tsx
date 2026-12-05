import { useSession } from '@/context/session-context'
import { Redirect } from 'expo-router'

export default function Index() {
  const { session } = useSession()

  return <Redirect href={session ? '/converter' : '/login'} />
}
