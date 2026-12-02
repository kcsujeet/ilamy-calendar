<script setup lang="ts">
import { IlamyCalendar } from '@ilamy/calendar/vue'
import { calendarPlugins, sampleEvents } from '../sample-data'
import './unstyled-calendar.css'
</script>

<template>
  <div class="unstyled-section">
    <p class="unstyled-description">
      Passes <code>unstyled</code> to disable all visual theme rules while keeping structural layout &amp; accessibility from <code>base.css</code>.
    </p>
    <div class="unstyled-stage">
      <IlamyCalendar
        :day-max-events="3"
        editable
        :events="sampleEvents"
        now-indicator
        :plugins="calendarPlugins"
        unstyled
        @events-change="(change) => console.log(change)"
      />
    </div>
  </div>
</template>
