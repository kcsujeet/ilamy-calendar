import type { EventFormSlotContext, SlotMount } from '@ilamy/calendar'

export const angularEventFormSlot: SlotMount<EventFormSlotContext> = {
	mount: (host, initialProps) => {
		let current = initialProps
		const backdrop = document.createElement('div')
		backdrop.className =
			'fixed inset-0 z-50 hidden items-center justify-center bg-black/40 p-4'
		backdrop.innerHTML = `
			<div role="dialog" aria-modal="true" class="w-full max-w-md rounded-xl border border-border bg-background p-5 shadow-xl">
				<h2 data-role="heading" class="text-base font-semibold"></h2>
				<form class="mt-4 space-y-4">
					<label class="block space-y-1.5 text-sm">
						<span class="font-medium">Title</span>
						<input data-role="title-input" class="w-full rounded-md border border-border bg-background px-3 py-2 text-sm" placeholder="Event title" type="text" />
					</label>
					<div class="flex items-center justify-end gap-2">
						<button data-role="delete-btn" type="button" class="mr-auto hidden rounded-md bg-destructive px-3 py-1.5 text-sm font-medium text-destructive-foreground">Delete</button>
						<button data-role="cancel-btn" type="button" class="rounded-md border border-border px-3 py-1.5 text-sm font-medium hover:bg-muted">Cancel</button>
						<button data-role="submit-btn" type="submit" class="rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground"></button>
					</div>
				</form>
			</div>
		`
		const form = backdrop.querySelector('form')!
		const heading = backdrop.querySelector('[data-role="heading"]')!
		const input = backdrop.querySelector<HTMLInputElement>(
			'[data-role="title-input"]'
		)!
		const deleteBtn = backdrop.querySelector<HTMLButtonElement>(
			'[data-role="delete-btn"]'
		)!
		const cancelBtn = backdrop.querySelector<HTMLButtonElement>(
			'[data-role="cancel-btn"]'
		)!
		const submitBtn = backdrop.querySelector<HTMLButtonElement>(
			'[data-role="submit-btn"]'
		)!

		const sync = (props: EventFormSlotContext, resetInput: boolean) => {
			current = props
			backdrop.classList.toggle('hidden', !props.open)
			backdrop.classList.toggle('flex', props.open)
			heading.textContent = props.event
				? 'Edit Event (Angular Slot)'
				: 'New Event (Angular Slot)'
			submitBtn.textContent = props.event ? 'Save' : 'Create'
			deleteBtn.classList.toggle('hidden', !(props.event && props.onDelete))
			if (resetInput) input.value = props.event?.title ?? ''
		}

		cancelBtn.onclick = () => current.onClose()
		deleteBtn.onclick = () => {
			if (current.event && current.onDelete) current.onDelete(current.event.id)
			current.onClose()
		}
		form.onsubmit = (e) => {
			e.preventDefault()
			const title = input.value.trim() || 'Untitled Event'
			if (current.event) {
				current.onUpdate(current.event.id, { title })
			} else {
				current.onAdd({
					id: crypto.randomUUID(),
					title,
					start: current.initialStart,
					end: current.initialEnd,
					allDay: current.initialAllDay,
				})
			}
			current.onClose()
		}

		sync(initialProps, true)
		host.appendChild(backdrop)

		return {
			update: (next) => {
				const reopened = !current.open && next.open
				sync(next, reopened)
			},
			destroy: () => backdrop.remove(),
		}
	},
}
