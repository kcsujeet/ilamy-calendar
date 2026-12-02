'use client'

import { IlamyCalendar } from '@ilamy/calendar/react'
import { useState } from 'react'
import './plain-css-calendar.css'
import { calendarPlugins, sampleEvents } from '../sample-data'

export function PlainCssCalendar() {
	const [dark, setDark] = useState(false)

	return (
		<div className="plain-css-section">
			<div className="plain-css-toolbar">
				<p className="plain-css-description">
					Uses <code>@ilamy/calendar/styles.css</code> (imported once in{' '}
					<code>src/styles/global.css</code>) + co-located{' '}
					<code>plain-css-calendar.css</code> <code>--ilamy-*</code> token
					overrides, with zero Tailwind classes here.
				</p>
				<button
					className="plain-css-toggle"
					onClick={() => setDark((prev) => !prev)}
					type="button"
				>
					{dark ? 'Light Theme' : 'Dark Theme'}
				</button>
			</div>
			<div
				className="plain-css-wrapper"
				data-theme={dark ? 'dark' : 'light'}
			>
				<IlamyCalendar
					className="plain-css-calendar"
					dayMaxEvents={3}
					editable
					events={sampleEvents}
					nowIndicator
					onEventsChange={(change) => console.log(change)}
					plugins={calendarPlugins}
				/>
			</div>
		</div>
	)
}
