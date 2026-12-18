<script setup lang="ts">
import type { EventFormSlotContext } from '@ilamy/calendar'
import {
	DialogContent,
	DialogOverlay,
	DialogPortal,
	DialogRoot,
	DialogTitle,
} from 'reka-ui'
import { ref } from 'vue'

const props = defineProps<{
	slotCtx: EventFormSlotContext
}>()

const title = ref('')

const syncDraft = () => {
	title.value = props.slotCtx.event?.title ?? ''
}

const submitForm = () => {
	const ctx = props.slotCtx
	const nextTitle = title.value.trim() || 'Untitled Event'
	if (ctx.event) {
		ctx.onUpdate(ctx.event.id, { title: nextTitle })
	} else {
		ctx.onAdd({
			id: crypto.randomUUID(),
			title: nextTitle,
			start: ctx.initialStart,
			end: ctx.initialEnd,
			allDay: ctx.initialAllDay,
		})
	}
	ctx.onClose()
}
</script>

<template>
  <DialogRoot
    :open="slotCtx.open"
    @update:open="(next) => { if (next) syncDraft(); else slotCtx.onClose() }"
  >
    <DialogPortal>
      <DialogOverlay class="fixed inset-0 z-50 bg-black/40" />
      <DialogContent class="fixed top-1/2 left-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border border-border bg-background p-5 shadow-xl">
        <DialogTitle class="text-base font-semibold">
          {{ slotCtx.event ? 'Edit Event (Reka UI)' : 'New Event (Reka UI)' }}
        </DialogTitle>
        <form class="mt-4 space-y-4" @submit.prevent="submitForm">
          <label class="block space-y-1.5 text-sm">
            <span class="font-medium">Title</span>
            <input
              v-model="title"
              class="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
              placeholder="Event title"
            />
          </label>
          <div class="flex items-center justify-end gap-2">
            <button
              v-if="slotCtx.event && slotCtx.onDelete"
              class="mr-auto rounded-md bg-destructive px-3 py-1.5 text-sm font-medium text-destructive-foreground"
              type="button"
              @click="slotCtx.onDelete(slotCtx.event.id); slotCtx.onClose()"
            >
              Delete
            </button>
            <button
              class="rounded-md border border-border px-3 py-1.5 text-sm font-medium hover:bg-muted"
              type="button"
              @click="slotCtx.onClose()"
            >
              Cancel
            </button>
            <button
              class="rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground"
              type="submit"
            >
              {{ slotCtx.event ? 'Save' : 'Create' }}
            </button>
          </div>
        </form>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>
