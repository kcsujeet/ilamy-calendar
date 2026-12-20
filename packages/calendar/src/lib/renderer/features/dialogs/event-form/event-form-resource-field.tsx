/** @jsxImportSource preact */
import type { Resource } from '@/'
import type { RendererActions } from '@/lib/renderer/types/renderer.types'

export const EventResourceField = ({
	resources,
	resourceId,
	t,
	onChange,
}: {
	resources: Resource[]
	resourceId: string
	t: RendererActions['t']
	onChange: (value: string) => void
}) => {
	if (resources.length === 0) return null
	return (
		<div>
			<label data-ilamy-part="form-label" htmlFor="resource">
				{t('resource')}
			</label>
			<select
				data-ilamy-slot="select"
				id="resource"
				name="resource"
				onChange={(evt) => onChange((evt.target as HTMLSelectElement).value)}
				value={resourceId}
			>
				{resources.map((resource) => (
					<option key={resource.id} value={String(resource.id)}>
						{resource.title}
					</option>
				))}
			</select>
		</div>
	)
}
