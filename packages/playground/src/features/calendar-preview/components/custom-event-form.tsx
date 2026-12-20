import {
	add,
	type EventFormSlotContext,
	now,
	toOffsetIso,
} from '@ilamy/calendar'
import { useIlamyCalendarContext } from '@ilamy/calendar/react'
import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'

// Custom event form — a bespoke modal passed via slots.eventForm.
export function CustomEventForm({
	open,
	event,
	initialStart,
	initialEnd,
	initialAllDay,
	initialResourceId,
	onAdd,
	onUpdate,
	onDelete,
	onClose,
}: EventFormSlotContext) {
	const { timezone } = useIlamyCalendarContext()
	const [title, setTitle] = useState(event?.title || '')

	useEffect(() => {
		setTitle(event?.title || '')
	}, [event])

	useEffect(() => {
		if (!open) return
		const onKeyDown = (evt: KeyboardEvent) => {
			if (evt.key === 'Escape') {
				evt.stopPropagation()
				onClose()
			}
		}
		window.addEventListener('keydown', onKeyDown, true)
		return () => window.removeEventListener('keydown', onKeyDown, true)
	}, [open, onClose])

	if (!open) return null

	const handleSubmit = (submitEvt: React.FormEvent) => {
		submitEvt.preventDefault()
		const zone = timezone ?? 'UTC'
		const startZoned = now(zone)
		const defaultStart = initialStart || toOffsetIso(startZoned)
		const defaultEnd = initialEnd || toOffsetIso(add(startZoned, 1, 'hour'))
		if (event?.id) {
			onUpdate(event.id, { ...event, title: title || 'New Event' })
		} else {
			onAdd({
				id: `event-${Date.now()}`,
				title: title || 'New Event',
				start: defaultStart,
				end: defaultEnd,
				allDay: initialAllDay,
				resourceId: initialResourceId,
			})
		}
		onClose()
	}

	return (
		<div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
			<div
				aria-modal="true"
				className="bg-background border border-border rounded-lg p-6 w-full max-w-md shadow-lg"
				role="dialog"
			>
				<h3 className="text-lg font-semibold mb-4 text-amber-500">
					Custom Event Form
				</h3>
				<p className="text-xs text-muted-foreground mb-4">
					This is a custom form rendered via slots.eventForm
				</p>
				<form className="space-y-4" onSubmit={handleSubmit}>
					<div>
						<label
							className="block text-sm font-medium mb-1"
							htmlFor="playground-event-form-title"
						>
							Event Title
						</label>
						<input
							className="w-full px-3 py-2 border border-border rounded-md bg-background"
							id="playground-event-form-title"
							onChange={(evt) => setTitle(evt.target.value)}
							placeholder="Enter event title"
							type="text"
							value={title}
						/>
					</div>
					<div className="flex gap-2 justify-end">
						{event?.id && onDelete && (
							<Button
								onClick={() => {
									onDelete(event.id)
									onClose()
								}}
								size="sm"
								type="button"
								variant="destructive"
							>
								Delete
							</Button>
						)}
						<Button onClick={onClose} size="sm" type="button" variant="outline">
							Cancel
						</Button>
						<Button size="sm" type="submit">
							{event?.id ? 'Update' : 'Create'}
						</Button>
					</div>
				</form>
			</div>
		</div>
	)
}
