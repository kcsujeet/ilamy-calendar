/** @jsxImportSource preact */
import type { EventFormBodyProps } from '@/lib/renderer/types/renderer-ui.types'
import { SLOT_EVENT_FORM } from '@/constants/plugin.constants'
import { PluginSlotHost } from '@/lib/renderer/components/plugin-slot-host'
import {
	EventColorSwatches,
	EventFormFooter,
	EventScheduleFields,
} from './event-form-fields'
import { EventResourceField } from './event-form-resource-field'
import { useNativeEventForm } from './use-native-event-form'

export const NativeEventFormBody = (props: EventFormBodyProps) => {
	const {
		existing,
		resources,
		locale,
		firstDayOfWeek,
		timeFormat,
		actions,
		onClose,
	} = props
	const { t } = actions
	const {
		draft,
		setDraft,
		validationError,
		titleInputRef,
		patch,
		patchSchedule,
		handleSubmit,
		handleDelete,
		pluginFormContext,
	} = useNativeEventForm(props)

	return (
		<form data-ilamy-part="form" onSubmit={handleSubmit}>
			<div data-ilamy-part="dialog-body">
				<div data-ilamy-part="form-stack">
					<div>
						<label data-ilamy-part="form-label" htmlFor="title">
							{t('title')}
						</label>
						<input
							data-ilamy-slot="input"
							id="title"
							name="title"
							onInput={(evt) =>
								patch('title', (evt.target as HTMLInputElement).value)
							}
							placeholder={t('eventTitlePlaceholder')}
							ref={titleInputRef}
							required
							type="text"
							value={draft.title}
						/>
					</div>
					<div>
						<label data-ilamy-part="form-label" htmlFor="description">
							{t('description')}
						</label>
						<textarea
							data-ilamy-slot="textarea"
							id="description"
							name="description"
							onInput={(evt) =>
								patch('description', (evt.target as HTMLTextAreaElement).value)
							}
							placeholder={t('eventDescriptionPlaceholder')}
							rows={3}
							value={draft.description}
						/>
					</div>
					<label data-ilamy-part="form-checkbox-row" htmlFor="allDay">
						<input
							checked={draft.allDay}
							id="allDay"
							name="allDay"
							onChange={(evt) =>
								setDraft((prev) => ({
									...prev,
									allDay: (evt.target as HTMLInputElement).checked,
									scheduleDirty: true,
								}))
							}
							type="checkbox"
						/>
						<span>{t('allDay')}</span>
					</label>
					<EventScheduleFields
						allDay={draft.allDay}
						endDate={draft.endDate}
						endTime={draft.endTime}
						firstDayOfWeek={firstDayOfWeek}
						locale={locale}
						onChangeEndDate={(picked) =>
							patchSchedule('end', { endDate: picked })
						}
						onChangeEndTime={(hour, minute) =>
							patchSchedule('end', { endTime: { hour, minute } })
						}
						onChangeStartDate={(picked) =>
							patchSchedule('start', { startDate: picked })
						}
						onChangeStartTime={(hour, minute) =>
							patchSchedule('start', { startTime: { hour, minute } })
						}
						startDate={draft.startDate}
						startTime={draft.startTime}
						t={t}
						timeFormat={timeFormat}
					/>
					<EventColorSwatches
						bgColor={draft.bgColor}
						onPick={(bgColor, fgColor) =>
							setDraft((prev) => ({
								...prev,
								bgColor,
								fgColor,
								colorChanged: true,
							}))
						}
						t={t}
					/>
					<div>
						<label data-ilamy-part="form-label" htmlFor="location">
							{t('location')}
						</label>
						<input
							data-ilamy-slot="input"
							id="location"
							name="location"
							onInput={(evt) =>
								patch('location', (evt.target as HTMLInputElement).value)
							}
							placeholder={t('eventLocationPlaceholder')}
							type="text"
							value={draft.location}
						/>
					</div>
					<EventResourceField
						onChange={(resourceId) =>
							setDraft((prev) => ({
								...prev,
								resourceId,
								resourceDirty: true,
							}))
						}
						resourceId={draft.resourceId}
						resources={resources}
						t={t}
					/>
					<PluginSlotHost
						context={pluginFormContext}
						plugins={actions.pluginRuntime.plugins}
						slotName={SLOT_EVENT_FORM}
					/>
					{validationError && (
						<p data-ilamy-part="form-error" role="alert">
							{validationError}
						</p>
					)}
				</div>
			</div>
			<EventFormFooter
				hasExisting={Boolean(existing)}
				onClose={onClose}
				onDelete={handleDelete}
				t={t}
			/>
		</form>
	)
}
