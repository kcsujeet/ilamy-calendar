<script setup lang="ts">
import { IlamyCalendar } from '@ilamy/calendar/vue'
import { ref } from 'vue'
import './plain-css-calendar.css'
import { calendarPlugins, sampleEvents } from '../sample-data'

const dark = ref(false)
</script>

<template>
  <div class="plain-css-section">
    <div class="plain-css-toolbar">
      <p class="plain-css-description">
        Uses <code>@ilamy/calendar/vue</code> + <code>@ilamy/calendar/styles.css</code>
        (imported once in <code>src/styles.css</code>) + co-located
        <code>plain-css-calendar.css</code> <code>--ilamy-*</code> token overrides,
        with zero Tailwind classes here.
      </p>
      <button
        class="plain-css-toggle"
        type="button"
        @click="dark = !dark"
      >
        {{ dark ? 'Light Theme' : 'Dark Theme' }}
      </button>
    </div>
    <div class="plain-css-wrapper" :data-theme="dark ? 'dark' : 'light'">
      <IlamyCalendar
        calendar-class="plain-css-calendar"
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
