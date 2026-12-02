'use client'

import type { CalendarEventInput, EventFormSlotContext } from '@ilamy/calendar'
import * as Dialog from '@radix-ui/react-dialog'
import { type FormEvent, useEffect, useState } from 'react'

export function RadixEventForm({
	open,
	event,
	initialStart,
	initialEnd,
	initialAllDay,
	onAdd,
	onUpdate,
	onDelete,
	onClose,
}: EventFormSlotContext) {
	const [title, setTitle] = useState('')

	useEffect(() => {
		if (open) setTitle(event?.title ?? '')
	}, [open, event])

	const handleSubmit = (e: FormEvent) => {
		e.preventDefault()
		const trimmed = title.trim() || 'Untitled Event'
		if (event) {
			onUpdate(event.id, { title: trimmed })
		} else {
			const input: CalendarEventInput = {
				id: crypto.randomUUID(),
				title: trimmed,
				start: initialStart,
				end: initialEnd,
				allDay: initialAllDay,
			}
			onAdd(input)
		}
		onClose()
	}

	return (
		<Dialog.Root
			onOpenChange={(next) => {
				if (!next) onClose()
			}}
			open={open}
		>
			<Dialog.Portal>
				<Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
				<Dialog.Content className="fixed top-1/2 left-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border border-border bg-background p-5 shadow-xl">
					<Dialog.Title className="text-base font-semibold">
						{event ? 'Edit Event (Radix UI)' : 'New Event (Radix UI)'}
					</Dialog.Title>
					<form className="mt-4 space-y-4" onSubmit={handleSubmit}>
						<label className="block space-y-1.5 text-sm">
							<span className="font-medium">Title</span>
							<input
								className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
								onChange={(e) => setTitle(e.target.value)}
								placeholder="Event title"
								value={title}
							/>
						</label>
						<div className="flex items-center justify-end gap-2">
							{event && onDelete && (
								<button
									className="mr-auto rounded-md bg-destructive px-3 py-1.5 text-sm font-medium text-destructive-foreground"
									onClick={() => {
										onDelete(event.id)
										onClose()
									}}
									type="button"
								>
									Delete
								</button>
							)}
							<button
								className="rounded-md border border-border px-3 py-1.5 text-sm font-medium hover:bg-muted"
								onClick={onClose}
								type="button"
							>
								Cancel
							</button>
							<button
								className="rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground"
								type="submit"
							>
								{event ? 'Save' : 'Create'}
							</button>
						</div>
					</form>
				</Dialog.Content>
			</Dialog.Portal>
		</Dialog.Root>
	)
}
