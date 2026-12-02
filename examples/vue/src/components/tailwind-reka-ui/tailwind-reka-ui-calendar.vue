<script setup lang="ts">
import { IlamyCalendar } from '@ilamy/calendar/vue'
import { ref } from 'vue'
import { calendarPlugins, sampleEvents } from '../sample-data'
import RekaEventForm from './event-form.vue'

const useCustomSlots = ref(true)
</script>

<template>
  <div class="space-y-3">
    <div class="flex items-center justify-between gap-4">
      <p class="text-sm text-muted-foreground">
        Auto-bridges Tailwind/shadcn tokens from <code>:root</code> with optional
        <code>reka-ui</code> Dialog in <code>#event-form</code> (toggle off to
        use built-in UI).
      </p>
      <button
        class="shrink-0 rounded-md border border-border px-3 py-1.5 text-sm font-medium hover:bg-muted"
        data-testid="toggle-custom-slots"
        type="button"
        @click="useCustomSlots = !useCustomSlots"
      >
        Custom Slots: {{ useCustomSlots ? 'On' : 'Off' }}
      </button>
    </div>
    <div class="h-[600px] w-full">
      <IlamyCalendar
        v-if="useCustomSlots"
        :day-max-events="3"
        editable
        :events="sampleEvents"
        now-indicator
        :plugins="calendarPlugins"
        @events-change="(change) => console.log(change)"
      >
        <template #event="{ event }">
          <div class="truncate px-1.5 py-0.5 text-xs font-semibold">
            {{ event.title }}
          </div>
        </template>
        <template #event-form="slotCtx">
          <RekaEventForm :slot-ctx="slotCtx" />
        </template>
      </IlamyCalendar>
      <IlamyCalendar
        v-else
        :day-max-events="3"
        editable
        :events="sampleEvents"
        now-indicator
        :plugins="calendarPlugins"
        @events-change="(change) => console.log(change)"
      />
    </div>
  </div>
</template>
