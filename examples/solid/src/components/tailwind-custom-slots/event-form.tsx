import type { CalendarEventInput, EventFormSlotContext } from '@ilamy/calendar'
import { type Accessor, createEffect, createSignal, Show } from 'solid-js'

export function SolidEventFormModal(ctx: Accessor<EventFormSlotContext>) {
	const [title, setTitle] = createSignal('')
	let wasOpen = false
	let lastId: string | number | null = null

	createEffect(
		() => ({ open: ctx().open, event: ctx().event }),
		(next) => {
			const nextId = next.event?.id ?? null
			if ((next.open && !wasOpen) || (next.open && nextId !== lastId)) {
				setTitle(next.event?.title ?? '')
			}
			wasOpen = next.open
			lastId = nextId
		}
	)

	const handleSubmit = (e: SubmitEvent) => {
		e.preventDefault()
		const c = ctx()
		const trimmed = title().trim() || 'Untitled Event'
		if (c.event) {
			c.onUpdate(c.event.id, { title: trimmed })
		} else {
			const input: CalendarEventInput = {
				id: crypto.randomUUID(),
				title: trimmed,
				start: c.initialStart,
				end: c.initialEnd,
				allDay: c.initialAllDay,
			}
			c.onAdd(input)
		}
		c.onClose()
	}

	return (
		<div class="contents">
			<Show when={ctx().open}>
				<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
					<div
						aria-modal="true"
						class="w-full max-w-md rounded-xl border border-border bg-background p-5 shadow-xl"
						role="dialog"
					>
						<h2 class="text-base font-semibold">
							{ctx().event ? 'Edit Event (Solid Slot)' : 'New Event (Solid Slot)'}
						</h2>
						<form class="mt-4 space-y-4" onSubmit={handleSubmit}>
							<label class="block space-y-1.5 text-sm">
								<span class="font-medium">Title</span>
								<input
									class="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
									onInput={(e) => setTitle(e.currentTarget.value)}
									placeholder="Event title"
									type="text"
									value={title()}
								/>
							</label>
							<div class="flex items-center justify-end gap-2">
								<Show when={ctx().event && ctx().onDelete}>
									<button
										class="mr-auto rounded-md bg-destructive px-3 py-1.5 text-sm font-medium text-destructive-foreground"
										onClick={() => {
											const c = ctx()
											if (c.event && c.onDelete) c.onDelete(c.event.id)
											c.onClose()
										}}
										type="button"
									>
										Delete
									</button>
								</Show>
								<button
									class="rounded-md border border-border px-3 py-1.5 text-sm font-medium hover:bg-muted"
									onClick={() => ctx().onClose()}
									type="button"
								>
									Cancel
								</button>
								<button
									class="rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground"
									type="submit"
								>
									{ctx().event ? 'Save' : 'Create'}
								</button>
							</div>
						</form>
					</div>
				</div>
			</Show>
		</div>
	) as unknown as Node
}
