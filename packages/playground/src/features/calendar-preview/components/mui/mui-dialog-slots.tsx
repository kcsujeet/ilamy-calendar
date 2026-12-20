import type {
	CalendarEventInput,
	EventFormSlotContext,
	MoreEventsDialogSlotContext,
	RecurrenceScopeDialogSlotContext,
} from '@ilamy/calendar'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import List from '@mui/material/List'
import ListItemButton from '@mui/material/ListItemButton'
import ListItemText from '@mui/material/ListItemText'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { type FormEvent, useEffect, useState } from 'react'
import { RECURRENCE_SCOPE_ITEMS } from '@/features/calendar-preview/constants/primitive-slot.constants'
import { resolveMoreEventDot } from '@/features/calendar-preview/utils/primitive-slot.utils'

/** Material UI `Dialog` region slot for `slots.eventForm` in React. */
export function MuiEventFormSlot({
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
	const [title, setTitle] = useState('')
	const [description, setDescription] = useState('')

	useEffect(() => {
		if (!open) return
		setTitle(event?.title ?? '')
		setDescription(event?.description ?? '')
	}, [open, event])

	const handleSubmit = (submitEvent: FormEvent) => {
		submitEvent.preventDefault()
		const payload: CalendarEventInput = {
			id: event ? event.id : `mui-${Date.now()}`,
			title: title.trim() || 'Untitled Event',
			start: event ? event.start : initialStart,
			end: event ? event.end : initialEnd,
			allDay: event ? event.allDay : initialAllDay,
			resourceId: event ? event.resourceId : initialResourceId,
			description,
		}
		if (event) onUpdate(event.id, payload)
		else onAdd(payload)
		onClose()
	}

	return (
		<Dialog
			fullWidth
			maxWidth="xs"
			onClose={onClose}
			open={open}
			slotProps={{
				paper: { 'data-testid': 'mui-event-form-dialog' } as Record<
					string,
					unknown
				>,
			}}
		>
			<DialogTitle>{event ? 'Edit Event' : 'Create Event'}</DialogTitle>
			<form onSubmit={handleSubmit}>
				<DialogContent
					sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}
				>
					<Typography color="text.secondary" variant="caption">
						Rendered via slots.eventForm with Material UI Dialog
					</Typography>
					<TextField
						autoFocus
						fullWidth
						label="Title"
						onChange={(evt) => setTitle(evt.target.value)}
						size="small"
						slotProps={{ htmlInput: { 'data-testid': 'mui-form-title' } }}
						value={title}
					/>
					<TextField
						fullWidth
						label="Description"
						multiline
						onChange={(evt) => setDescription(evt.target.value)}
						rows={3}
						size="small"
						slotProps={{ htmlInput: { 'data-testid': 'mui-form-description' } }}
						value={description}
					/>
				</DialogContent>
				<DialogActions sx={{ px: 3, pb: 2 }}>
					{event && onDelete && (
						<Button
							color="error"
							data-testid="mui-form-delete"
							onClick={() => {
								onDelete(event.id)
								onClose()
							}}
							sx={{ mr: 'auto' }}
						>
							Delete
						</Button>
					)}
					<Button data-testid="mui-form-cancel" onClick={onClose}>
						Cancel
					</Button>
					<Button data-testid="mui-form-save" type="submit" variant="contained">
						{event ? 'Update' : 'Create'}
					</Button>
				</DialogActions>
			</form>
		</Dialog>
	)
}

export function MuiMoreEventsDialogSlot({
	open,
	title,
	events,
	onEventClick,
	onClose,
}: MoreEventsDialogSlotContext) {
	return (
		<Dialog
			fullWidth
			maxWidth="xs"
			onClose={onClose}
			open={open}
			slotProps={{
				paper: { 'data-testid': 'mui-more-events-dialog' } as Record<
					string,
					unknown
				>,
			}}
		>
			<DialogTitle>{title}</DialogTitle>
			<DialogContent dividers sx={{ padding: 0 }}>
				<List dense>
					{events.map((event) => {
						const dot = resolveMoreEventDot(event)
						return (
							<ListItemButton
								key={String(event.id)}
								onClick={() => {
									onEventClick(event)
									onClose()
								}}
								sx={{ gap: 1 }}
							>
								<Box
									aria-hidden="true"
									className={`size-2.5 rounded-full shrink-0 border border-border/50 ${dot.className}`}
									style={dot.style}
								/>
								<ListItemText primary={event.title} />
							</ListItemButton>
						)
					})}
				</List>
			</DialogContent>
			<DialogActions>
				<Button onClick={onClose}>Close</Button>
			</DialogActions>
		</Dialog>
	)
}

/** Material UI `Dialog` region slot for `slots.recurrenceScopeDialog` in React. */
export function MuiRecurrenceScopeDialogSlot({
	open,
	event,
	operation,
	onConfirm,
	onCancel,
	t,
}: RecurrenceScopeDialogSlotContext) {
	const isEdit = operation === 'edit'
	const titleText = t(isEdit ? 'editRecurringEvent' : 'deleteRecurringEvent')
	const question = t(
		isEdit ? 'editRecurringEventQuestion' : 'deleteRecurringEventQuestion'
	)
	return (
		<Dialog
			fullWidth
			maxWidth="xs"
			onClose={onCancel}
			open={open}
			slotProps={{
				paper: { 'data-testid': 'mui-recurrence-scope-dialog' } as Record<
					string,
					unknown
				>,
			}}
		>
			<DialogTitle>{titleText}</DialogTitle>
			<DialogContent dividers sx={{ pt: 1.5 }}>
				<Typography color="text.secondary" sx={{ mb: 1.5 }} variant="caption">
					&ldquo;{event?.title}&rdquo; {question}
				</Typography>
				<List
					disablePadding
					sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}
				>
					{RECURRENCE_SCOPE_ITEMS.map((item) => (
						<ListItemButton
							data-testid={`scope-option-${item.scope}`}
							key={item.scope}
							onClick={() => onConfirm(item.scope)}
							sx={{ border: 1, borderColor: 'divider', borderRadius: 1 }}
						>
							<ListItemText
								primary={t(item.titleKey)}
								secondary={t(isEdit ? item.editKey : item.deleteKey)}
							/>
						</ListItemButton>
					))}
				</List>
			</DialogContent>
			<DialogActions>
				<Button onClick={onCancel}>{t('cancel')}</Button>
			</DialogActions>
		</Dialog>
	)
}
