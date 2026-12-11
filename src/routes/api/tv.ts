import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/api/tv')({
  server: {
    handlers: {
      GET: async ({ request }: { request: Request }) => {
        const { db } = await import('#/lib/db/client')
        const { tanganiTv } = await import('#/lib/tv/api')
        return tanganiTv(db, request, Date.now())
      },
    },
  },
})
