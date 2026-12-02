'use client'

import type { MoreEventsDialogSlotContext } from '@ilamy/calendar'
import * as Dialog from '@radix-ui/react-dialog'

export function RadixMoreEventsDialog({
	open,
	title,
	events,
	onEventClick,
	onClose,
}: MoreEventsDialogSlotContext) {
	return (
		<Dialog.Root
			onOpenChange={(next) => {
				if (!next) onClose()
			}}
			open={open}
		>
			<Dialog.Portal>
				<Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
				<Dialog.Content className="fixed top-1/2 left-1/2 z-50 w-full max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-xl border border-border bg-background p-5 shadow-xl">
					<Dialog.Title className="text-base font-semibold">{title}</Dialog.Title>
					<ul className="mt-3 space-y-1.5">
						{events.map((item) => (
							<li key={item.id}>
								<button
									className="w-full rounded-md border border-border px-3 py-2 text-left text-sm hover:bg-muted"
									onClick={() => {
										onClose()
										onEventClick(item)
									}}
									type="button"
								>
									{item.title}
								</button>
							</li>
						))}
					</ul>
				</Dialog.Content>
			</Dialog.Portal>
		</Dialog.Root>
	)
}
