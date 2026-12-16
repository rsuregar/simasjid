'use client'

import { AlertTriangle } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export default function KasError({
  error,
  retry,
}: {
  error: Error & { digest?: string }
  retry: () => void
}) {
  return (
    <Card className="mx-auto max-w-lg">
      <CardHeader>
        <CardTitle>
          <h1 className="font-serif text-xl font-bold">
            Gagal memuat halaman kas
          </h1>
        </CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4">
        <Alert variant="destructive">
          <AlertTriangle className="size-4" aria-hidden="true" />
          <AlertTitle>Terjadi gangguan saat membaca data kas</AlertTitle>
          <AlertDescription>
            {error.message || 'Silakan coba muat ulang beberapa saat lagi.'}
          </AlertDescription>
        </Alert>
        <div>
          <Button type="button" className="min-h-11" onClick={retry}>
            Coba lagi
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
