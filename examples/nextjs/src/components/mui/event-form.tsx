'use client'

import type { CalendarEventInput, EventFormSlotContext } from '@ilamy/calendar'
import {
	Button,
	Dialog,
	DialogActions,
	DialogContent,
	DialogTitle,
	TextField,
} from '@mui/material'
import { type FormEvent, useEffect, useState } from 'react'

export function MuiEventForm({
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
		<Dialog fullWidth maxWidth="xs" onClose={onClose} open={open}>
			<form onSubmit={handleSubmit}>
				<DialogTitle>
					{event ? 'Edit Event (MUI)' : 'New Event (MUI)'}
				</DialogTitle>
				<DialogContent>
					<TextField
						autoFocus
						fullWidth
						label="Title"
						margin="dense"
						onChange={(e) => setTitle(e.target.value)}
						value={title}
					/>
				</DialogContent>
				<DialogActions>
					{event && onDelete && (
						<Button
							color="error"
							onClick={() => {
								onDelete(event.id)
								onClose()
							}}
							sx={{ mr: 'auto' }}
						>
							Delete
						</Button>
					)}
					<Button onClick={onClose}>Cancel</Button>
					<Button type="submit" variant="contained">
						{event ? 'Save' : 'Create'}
					</Button>
				</DialogActions>
			</form>
		</Dialog>
	)
}
