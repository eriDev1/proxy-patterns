import { createFileRoute } from '@tanstack/react-router'
import { SourceSettingsForm } from '#/features/settings/SourceSettingsForm'
import { useSources } from '#/features/sources/hooks'
import { ErrorMessage } from '#/ui/ErrorMessage'
import { PageHeader } from '#/ui/PageHeader'

export const Route = createFileRoute('/settings')({
  component: SettingsPage,
})

function SettingsPage() {
  const sources = useSources()
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Settings"
        description="Changes apply immediately, without restarting the server."
      />
      <ErrorMessage message={sources.error?.message} />
      <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
        {sources.data?.map((source) => (
          <SourceSettingsForm
            key={`${source.name}-${JSON.stringify(source.settings)}`}
            source={source}
          />
        ))}
      </div>
    </div>
  )
}
