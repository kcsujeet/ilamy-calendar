<script lang="ts">
	import type { CalendarEventInput, EventFormSlotContext } from '@ilamy/calendar'
	import { Dialog } from 'bits-ui'

	let {
		open,
		event,
		initialStart,
		initialEnd,
		initialAllDay,
		onAdd,
		onUpdate,
		onDelete,
		onClose,
	}: EventFormSlotContext = $props()

	let title = $state('')
	let wasOpen = false
	let lastId: string | number | null = null

	$effect(() => {
		const nextId = event?.id ?? null
		if ((open && !wasOpen) || (open && nextId !== lastId)) {
			title = event?.title ?? ''
		}
		wasOpen = open
		lastId = nextId
	})

	const handleSubmit = (e: SubmitEvent) => {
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
</script>

<Dialog.Root
	onOpenChange={(nextOpen) => {
		if (!nextOpen) onClose()
	}}
	{open}
>
	<Dialog.Portal>
		<Dialog.Overlay class="fixed inset-0 z-50 bg-black/40" />
		<Dialog.Content
			class="fixed top-1/2 left-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border border-border bg-background p-5 shadow-xl"
		>
			<Dialog.Title class="text-base font-semibold">
				{event ? 'Edit Event (Bits UI)' : 'New Event (Bits UI)'}
			</Dialog.Title>
			<form class="mt-4 space-y-4" onsubmit={handleSubmit}>
				<label class="block space-y-1.5 text-sm">
					<span class="font-medium">Title</span>
					<input
						bind:value={title}
						class="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
						placeholder="Event title"
						type="text"
					/>
				</label>
				<div class="flex items-center justify-end gap-2">
					{#if event && onDelete}
						<button
							class="mr-auto rounded-md bg-destructive px-3 py-1.5 text-sm font-medium text-destructive-foreground"
							onclick={() => {
								onDelete(event.id)
								onClose()
							}}
							type="button"
						>
							Delete
						</button>
					{/if}
					<button
						class="rounded-md border border-border px-3 py-1.5 text-sm font-medium hover:bg-muted"
						onclick={onClose}
						type="button"
					>
						Cancel
					</button>
					<button
						class="rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground"
						type="submit"
					>
						{event ? 'Save' : 'Create'}
					</button>
				</div>
			</form>
		</Dialog.Content>
	</Dialog.Portal>
</Dialog.Root>
