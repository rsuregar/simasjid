import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/api/cron/harian')({
  server: {
    handlers: {
      GET: async ({ request }: { request: Request }) => {
        const { db } = await import('#/lib/db/client')
        const { tanganiCronHarian } = await import('#/lib/cron/harian')
        return tanganiCronHarian(
          db,
          request,
          process.env.CRON_SECRET,
          Date.now(),
        )
      },
    },
  },
})
