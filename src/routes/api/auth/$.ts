import { createFileRoute } from '@tanstack/react-router'

const tangani = async ({ request }: { request: Request }) => {
  const { getAuth } = await import('#/lib/auth/auth')
  return (await getAuth()).handler(request)
}

export const Route = createFileRoute('/api/auth/$')({
  server: { handlers: { GET: tangani, POST: tangani } },
})
