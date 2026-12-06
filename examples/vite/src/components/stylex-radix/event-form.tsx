import type { CalendarEventInput, EventFormSlotContext } from '@ilamy/calendar'
import * as Dialog from '@radix-ui/react-dialog'
import * as stylex from '@stylexjs/stylex'
import { type FormEvent, useEffect, useState } from 'react'
import { stylexStyles } from './styles'

export function StylexRadixEventForm({
	open,
	event,
	initialStart,
	initialEnd,
	initialAllDay,
	onAdd,
	onUpdate,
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
				<Dialog.Overlay {...stylex.props(stylexStyles.dialogOverlay)} />
				<Dialog.Content {...stylex.props(stylexStyles.dialogContent)}>
					<Dialog.Title style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>
						{event ? 'Edit Event (StyleX + Radix)' : 'New Event (StyleX + Radix)'}
					</Dialog.Title>
					<form
						onSubmit={handleSubmit}
						style={{ marginTop: 14, display: 'grid', gap: 12 }}
					>
						<input
							onChange={(e) => setTitle(e.target.value)}
							placeholder="Event title"
							style={{
								padding: '8px 10px',
								borderRadius: 8,
								border: '1px solid #cbd5e1',
								fontSize: 14,
							}}
							value={title}
						/>
						<div
							style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}
						>
							<button
								onClick={onClose}
								type="button"
								{...stylex.props(stylexStyles.btn)}
							>
								Cancel
							</button>
							<button type="submit" {...stylex.props(stylexStyles.primaryBtn)}>
								{event ? 'Save' : 'Create'}
							</button>
						</div>
					</form>
				</Dialog.Content>
			</Dialog.Portal>
		</Dialog.Root>
	)
}
