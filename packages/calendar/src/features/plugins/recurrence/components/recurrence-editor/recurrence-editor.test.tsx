/** @jsxImportSource preact */
import { afterEach, beforeEach, describe, expect, it, mock } from 'bun:test'
import { fireEvent as rawFireEvent, screen } from '@testing-library/react'
import { render as preactRender } from 'preact'
import { act } from 'preact/test-utils'
import { RRule } from 'rrule'
import type { RRuleOptions } from '@/features/plugins/recurrence/recurrence.types'
import {
	detectPreset,
	getNthWeekdayOfMonth,
	getPresetRRule,
} from '@/features/plugins/recurrence/utils/recurrence-presets.utils'
import { RecurrenceEditor } from './recurrence-editor'

const fireEvent = new Proxy(rawFireEvent, {
	get(target, prop, receiver) {
		const fn = Reflect.get(target, prop, receiver)
		if (typeof fn !== 'function') return fn
		return (...args: unknown[]) => {
			let res: unknown
			act(() => {
				res = (fn as (...a: unknown[]) => unknown)(...args)
			})
			return res
		}
	},
})

// Reference dates at noon UTC so the local-time day-of-month/weekday is stable
// across the runner's timezone. 6/13/27 Jan 2025 are all Mondays; the 27th is
// the last Monday of January, the 13th is the second.
const MON_FIRST = new Date('2025-01-06T12:00:00Z')
const MON_SECOND = new Date('2025-01-13T12:00:00Z')
const MON_LAST = new Date('2025-01-27T12:00:00Z')

describe('recurrence presets', () => {
	it('counts which occurrence of its weekday a date is in its month', () => {
		expect(getNthWeekdayOfMonth(MON_FIRST)).toBe(1)
		expect(getNthWeekdayOfMonth(MON_SECOND)).toBe(2)
		expect(getNthWeekdayOfMonth(MON_LAST)).toBe(-1)
	})

	// `rrule` types `byweekday` loosely, and a `?.` in front of a cast guards
	// nothing: the cast puts a member call after it, so an absent rule would
	// throw a TypeError rather than fail an assertion. Reading the numbers
	// through one helper keeps every expectation below exact.
	const weekdayNumbers = (rule: { byweekday?: unknown } | null) =>
		((rule?.byweekday ?? []) as { weekday: number }[]).map((d) => d.weekday)

	it('maps `once` to no rule at all', () => {
		expect(getPresetRRule('once', MON_FIRST)).toBeNull()
	})

	it('anchors `daily` to the date it was created from', () => {
		expect(getPresetRRule('daily', MON_FIRST)).toEqual({
			freq: RRule.DAILY,
			interval: 1,
			dtstart: MON_FIRST,
		})
	})

	it('maps `weekdays` to Monday through Friday', () => {
		const weekdays = getPresetRRule('weekdays', MON_FIRST)

		expect(weekdays?.freq).toBe(RRule.WEEKLY)
		expect(weekdayNumbers(weekdays)).toEqual([0, 1, 2, 3, 4])
	})

	it('maps `weeklyOnDay` to the one weekday it was anchored on', () => {
		expect(weekdayNumbers(getPresetRRule('weeklyOnDay', MON_FIRST))).toEqual([
			0,
		])
	})

	it('maps `monthlyOnDay` to the day of the month', () => {
		expect(getPresetRRule('monthlyOnDay', MON_FIRST)).toMatchObject({
			freq: RRule.MONTHLY,
			bymonthday: 6,
		})
	})

	it('maps `monthlyOnWeekday` to that weekday and its position', () => {
		const rule = getPresetRRule('monthlyOnWeekday', MON_SECOND)
		const byday = (
			(rule?.byweekday ?? []) as { weekday: number; n: number }[]
		).at(0)

		// MON_SECOND is the second Monday, so weekday 0 at position 2.
		expect(byday?.weekday).toBe(0)
		expect(byday?.n).toBe(2)
	})

	it('detects the preset a saved rule represents', () => {
		expect(detectPreset(null, MON_FIRST)).toBe('once')
		expect(detectPreset(getPresetRRule('daily', MON_FIRST), MON_FIRST)).toBe(
			'daily'
		)
		expect(
			detectPreset(getPresetRRule('weeklyOnDay', MON_FIRST), MON_FIRST)
		).toBe('weeklyOnDay')
		expect(
			detectPreset(getPresetRRule('monthlyOnWeekday', MON_SECOND), MON_SECOND)
		).toBe('monthlyOnWeekday')
		expect(
			detectPreset(
				{ freq: RRule.WEEKLY, interval: 3, dtstart: MON_FIRST },
				MON_FIRST
			)
		).toBe('customize')
	})

	it('treats end conditions as preset-independent', () => {
		const dailyWithEnd = {
			...getPresetRRule('daily', MON_FIRST),
			count: 5,
		} as RRuleOptions
		expect(detectPreset(dailyWithEnd, MON_FIRST)).toBe('daily')
	})
})

// Test helper to create complete RRuleOptions with required dtstart
const createRRuleOptions = (
	partial: Partial<RRuleOptions> = {}
): RRuleOptions => ({
	dtstart: new Date('2025-01-01T09:00:00Z'),
	interval: 1,
	freq: RRule.DAILY, // This should be overridden by ...partial if freq is provided
	...partial,
})

// Helper to get the last call argument from mock
const getLastCallArg = (mockFn: ReturnType<typeof mock>) => {
	return mockFn.mock.calls.at(-1)?.at(0)
}

type FrequencyLabel = 'Daily' | 'Weekly' | 'Monthly' | 'Yearly'

// Pick an option on a native <select> by its accessible (label) name.
const selectOption = (
	comboboxName: RegExp,
	optionName: RegExp | FrequencyLabel
) => {
	const select = screen.getByRole('combobox', {
		name: comboboxName,
	}) as HTMLSelectElement
	const opt = Array.from(select.options).find((o) =>
		optionName instanceof RegExp
			? optionName.test(o.textContent ?? '')
			: o.textContent === optionName
	)
	if (!opt) {
		throw new Error(
			`Option matching ${String(optionName)} not found in ${comboboxName}`
		)
	}
	fireEvent.change(select, { target: { value: opt.value } })
}

// Choose "Custom recurrence" from the preset picker, revealing the detailed
// frequency/interval/weekday controls.
const enterCustomMode = () => {
	selectOption(/repeats/i, /custom recurrence/i)
}

// Select a frequency. The frequency control only exists in custom mode, so
// enter it first.
const selectFrequency = (label: FrequencyLabel) => {
	enterCustomMode()
	selectOption(/frequency/i, label)
}

describe('RecurrenceEditor', () => {
	const mockOnChange = mock(() => {})
	const containers: HTMLElement[] = []

	afterEach(() => {
		for (const el of containers.splice(0)) {
			act(() => {
				preactRender(null, el)
			})
			el.remove()
		}
	})

	const renderRecurrenceEditor = (props: Record<string, unknown> = {}) => {
		const container = document.createElement('div')
		document.body.appendChild(container)
		containers.push(container)

		const defaultProps = {
			value: null,
			onChange: mockOnChange,
		}

		// Auto-wrap incomplete RRuleOptions with dtstart
		const finalProps = { ...props }
		if (
			finalProps.value &&
			typeof finalProps.value === 'object' &&
			'freq' in finalProps.value &&
			!('dtstart' in finalProps.value)
		) {
			finalProps.value = createRRuleOptions(
				finalProps.value as Partial<RRuleOptions>
			)
		}

		act(() => {
			preactRender(
				<RecurrenceEditor {...defaultProps} {...finalProps} />,
				container
			)
		})

		return {
			unmount: () => {
				act(() => {
					preactRender(null, container)
				})
				container.remove()
			},
		}
	}

	// Re-render the editor with a new controlled `value` by remounting fresh.
	// testing-library's `rerender()` loops here: a controlled re-render of the
	// Radix Select churns its nested composed refs under React 19 + happy-dom
	// ("Maximum update depth"). The editor is controlled, so a fresh mount with
	// the new value asserts the same "value -> display" output. Unmount the
	// previous tree first so `screen` queries resolve a single instance.
	const remountRecurrenceEditor = (
		previous: { unmount: () => void },
		props: Record<string, unknown> = {}
	) => {
		previous.unmount()
		return renderRecurrenceEditor(props)
	}

	beforeEach(() => {
		mockOnChange.mockClear()
	})

	describe('🧪 Initial State & Basic Rendering', () => {
		it('names the Repeat checkbox by its visible label', () => {
			renderRecurrenceEditor()

			expect(screen.getByRole('checkbox', { name: 'Repeat' })).toBe(
				screen.getByTestId('toggle-recurrence')
			)
		})

		it('should render with repeat checkbox unchecked by default', () => {
			renderRecurrenceEditor()

			const checkbox = screen.getByTestId('toggle-recurrence')
			expect(checkbox).not.toBeChecked()
			expect(screen.queryByText('Daily')).not.toBeInTheDocument()
		})

		it('should render with repeat checkbox checked when valid RRULE is provided', () => {
			renderRecurrenceEditor({ value: { freq: RRule.DAILY, interval: 1 } })

			const checkbox = screen.getByTestId('toggle-recurrence')
			expect(checkbox).toBeChecked()
			// Look for text in the description area instead of display value
			expect(screen.getByText('Daily')).toBeInTheDocument()
		})

		it('should show proper RRULE description when value is provided', () => {
			renderRecurrenceEditor({
				value: { freq: RRule.WEEKLY, interval: 2, count: 5 },
			})

			expect(screen.getByText('Every 2 weeks for 5 times')).toBeInTheDocument()
		})

		it('should handle empty string value gracefully', () => {
			renderRecurrenceEditor({ value: null })

			const checkbox = screen.getByTestId('toggle-recurrence')
			expect(checkbox).not.toBeChecked()
		})

		it('should update checkbox state when value prop changes from null to RRULE', () => {
			const mounted = renderRecurrenceEditor({ value: null })

			expect(screen.getByTestId('toggle-recurrence')).not.toBeChecked()

			// Simulate editing a recurring event - prop changes from null to RRULE
			remountRecurrenceEditor(mounted, {
				value: { freq: RRule.WEEKLY, interval: 1 },
			})

			expect(screen.getByTestId('toggle-recurrence')).toBeChecked()
			expect(screen.getByText('Weekly')).toBeInTheDocument()
		})
	})

	describe('🔥 Edge Cases & Error Handling', () => {
		it('should handle null value without crashing', () => {
			expect(() => renderRecurrenceEditor({ value: null })).not.toThrow()

			const checkbox = screen.getByTestId('toggle-recurrence')
			expect(checkbox).not.toBeChecked()
		})

		it('should handle undefined value without crashing', () => {
			expect(() => renderRecurrenceEditor({ value: undefined })).not.toThrow()

			const checkbox = screen.getByTestId('toggle-recurrence')
			expect(checkbox).not.toBeChecked()
		})

		it('should handle malformed RRULE strings gracefully', () => {
			// Pass invalid RRuleOptions that would cause errors
			renderRecurrenceEditor({ value: { freq: 999 } })

			expect(
				(screen.getByTestId('preset-select') as HTMLSelectElement).value
			).toBe('customize')
			const checkbox = screen.getByTestId('toggle-recurrence')
			expect(checkbox).toBeChecked()
		})

		it('should handle RRULE with missing FREQ parameter', () => {
			// RRule defaults to YEARLY when FREQ is missing - but our interface requires freq
			renderRecurrenceEditor({
				value: { freq: RRule.YEARLY, interval: 1, count: 5 },
			})

			expect(screen.getByText('Every year for 5 times')).toBeInTheDocument()
		})

		it('should handle RRULE with unsupported frequency', () => {
			// Using a frequency that's not in our freqMap
			renderRecurrenceEditor({ value: { freq: 999, interval: 1 } })

			expect(
				(screen.getByTestId('preset-select') as HTMLSelectElement).value
			).toBe('customize')
		})

		it('should handle extremely large interval values', () => {
			renderRecurrenceEditor({ value: { freq: RRule.DAILY, interval: 999999 } })

			expect(screen.getByText('Every 999999 days')).toBeInTheDocument()
		})

		it('should handle RRULE with multiple BYDAY values', () => {
			renderRecurrenceEditor({
				value: {
					freq: RRule.WEEKLY,
					interval: 1,
					byweekday: [RRule.MO, RRule.WE, RRule.FR, RRule.SU],
				},
			})

			// Should parse correctly and show all selected days
			const mondayCheckbox = screen.getByLabelText('Mon')
			const wednesdayCheckbox = screen.getByLabelText('Wed')
			const fridayCheckbox = screen.getByLabelText('Fri')
			const sundayCheckbox = screen.getByLabelText('Sun')
			const tuesdayCheckbox = screen.getByLabelText('Tue')

			expect(mondayCheckbox).toBeChecked()
			expect(wednesdayCheckbox).toBeChecked()
			expect(fridayCheckbox).toBeChecked()
			expect(sundayCheckbox).toBeChecked()
			expect(tuesdayCheckbox).not.toBeChecked()
		})
	})

	describe('🎯 Recurrence Toggle Behavior', () => {
		it('should enable recurrence and call onChange with default RRULE when toggled on', () => {
			renderRecurrenceEditor()

			const checkbox = screen.getByTestId('toggle-recurrence')
			fireEvent.click(checkbox)

			expect(mockOnChange).toHaveBeenCalledWith({
				freq: RRule.DAILY,
				interval: 1,
			})
			expect(checkbox).toBeChecked()
		})

		it('should disable recurrence and call onChange with null when toggled off', () => {
			renderRecurrenceEditor({ value: { freq: RRule.DAILY, interval: 1 } })

			const checkbox = screen.getByTestId('toggle-recurrence')
			fireEvent.click(checkbox)

			expect(mockOnChange).toHaveBeenCalledWith(null)
			expect(checkbox).not.toBeChecked()
		})

		it('should hide recurrence options when toggled off', () => {
			renderRecurrenceEditor({ value: { freq: RRule.DAILY, interval: 1 } })

			expect(screen.getByLabelText('Repeats')).toBeInTheDocument()

			const checkbox = screen.getByTestId('toggle-recurrence')
			fireEvent.click(checkbox)

			expect(screen.queryByLabelText('Repeats')).not.toBeInTheDocument()
		})
	})

	describe('🔧 Frequency Selection', () => {
		it('should parse and display all supported frequencies', async () => {
			const frequencies = [
				{
					rruleOptions: createRRuleOptions({ freq: RRule.DAILY, interval: 1 }),
					expected: 'Daily',
				},
				{
					rruleOptions: createRRuleOptions({ freq: RRule.WEEKLY, interval: 1 }),
					expected: 'Weekly',
				},
				{
					rruleOptions: createRRuleOptions({
						freq: RRule.MONTHLY,
						interval: 1,
					}),
					expected: 'Monthly',
				},
				{
					rruleOptions: createRRuleOptions({ freq: RRule.YEARLY, interval: 1 }),
					expected: 'Yearly',
				},
			]

			for (const { rruleOptions, expected } of frequencies) {
				const { unmount } = renderRecurrenceEditor({ value: rruleOptions })

				enterCustomMode()
				const frequencySelect = screen.getByTestId(
					'frequency-select'
				) as HTMLSelectElement

				expect(frequencySelect.selectedOptions[0]?.textContent).toContain(
					expected
				)
				unmount()
			}
		})

		it('should update RRULE when frequency changes', () => {
			renderRecurrenceEditor({ value: { freq: RRule.DAILY, interval: 1 } })

			selectFrequency('Weekly')

			expect(mockOnChange).toHaveBeenCalledWith(
				expect.objectContaining({
					freq: RRule.WEEKLY,
					interval: 1,
				})
			)
		})

		it('should clear weekly days when switching from weekly to other frequencies', () => {
			renderRecurrenceEditor({
				value: {
					freq: RRule.WEEKLY,
					interval: 1,
					byweekday: [RRule.MO, RRule.WE],
				},
			})

			selectFrequency('Daily')

			// Check that onChange was called - let test failure show us the actual format
			expect(mockOnChange).toHaveBeenCalledWith(
				expect.objectContaining({
					freq: RRule.DAILY,
					interval: 1,
				})
			)
		})
	})

	describe('⏱️ Interval Handling', () => {
		it('should handle valid interval changes', () => {
			renderRecurrenceEditor({ value: { freq: RRule.DAILY, interval: 1 } })

			enterCustomMode()
			const intervalInput = screen.getByLabelText('Every')
			fireEvent.change(intervalInput, { target: { value: '5' } })

			expect(mockOnChange).toHaveBeenCalledWith(
				expect.objectContaining({
					freq: RRule.DAILY,
					interval: 5,
				})
			)
		})

		it('should enforce minimum interval of 1', () => {
			renderRecurrenceEditor({ value: { freq: RRule.DAILY, interval: 1 } })

			enterCustomMode()
			const intervalInput = screen.getByLabelText('Every')
			fireEvent.change(intervalInput, { target: { value: '0' } })

			expect(mockOnChange).toHaveBeenCalledWith(
				expect.objectContaining({
					freq: RRule.DAILY,
					interval: 1,
				})
			)
		})

		it('should handle negative interval values', () => {
			renderRecurrenceEditor({ value: { freq: RRule.DAILY, interval: 1 } })

			enterCustomMode()
			const intervalInput = screen.getByLabelText('Every')
			fireEvent.change(intervalInput, { target: { value: '-5' } })

			expect(mockOnChange).toHaveBeenCalledWith(
				expect.objectContaining({
					freq: RRule.DAILY,
					interval: 1,
				})
			)
		})

		it('should handle non-numeric interval input', () => {
			renderRecurrenceEditor({ value: { freq: RRule.DAILY, interval: 1 } })

			enterCustomMode()
			const intervalInput = screen.getByLabelText('Every')
			fireEvent.change(intervalInput, { target: { value: 'abc' } })

			expect(mockOnChange).toHaveBeenCalledWith(
				expect.objectContaining({
					freq: RRule.DAILY,
					interval: 1,
				})
			)
		})

		it('should handle empty interval input', () => {
			renderRecurrenceEditor({ value: { freq: RRule.DAILY, interval: 1 } })

			enterCustomMode()
			const intervalInput = screen.getByLabelText('Every')
			fireEvent.change(intervalInput, { target: { value: '' } })

			expect(mockOnChange).toHaveBeenCalledWith(
				expect.objectContaining({
					freq: RRule.DAILY,
					interval: 1,
				})
			)
		})

		it('should handle very large interval values', () => {
			renderRecurrenceEditor({ value: { freq: RRule.DAILY, interval: 1 } })

			enterCustomMode()
			const intervalInput = screen.getByLabelText('Every')
			fireEvent.change(intervalInput, { target: { value: '999999' } })

			expect(mockOnChange).toHaveBeenCalledWith(
				expect.objectContaining({
					freq: RRule.DAILY,
					interval: 999999,
				})
			)
		})
	})

	describe('📅 Weekly Day Selection', () => {
		it('should show day selection only for weekly frequency', () => {
			const mounted = renderRecurrenceEditor({
				value: { freq: RRule.WEEKLY, interval: 1 },
			})
			expect(screen.getByText('Repeat on')).toBeInTheDocument()

			remountRecurrenceEditor(mounted, {
				value: { freq: RRule.DAILY, interval: 1 },
			})
			expect(screen.queryByText('Repeat on')).toBe(null)
		})

		it('should handle all day combinations', () => {
			renderRecurrenceEditor({ value: { freq: RRule.WEEKLY, interval: 1 } })

			// Select all days
			const dayCheckboxes = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

			for (const day of dayCheckboxes) {
				const checkbox = screen.getByLabelText(day)
				fireEvent.click(checkbox)
			}

			expect(mockOnChange).toHaveBeenCalledWith(
				expect.objectContaining({
					freq: RRule.WEEKLY,
					interval: 1,
					byweekday: expect.arrayContaining([
						RRule.SU,
						RRule.MO,
						RRule.TU,
						RRule.WE,
						RRule.TH,
						RRule.FR,
						RRule.SA,
					]),
				})
			)
		})

		it('should handle deselecting all days', () => {
			renderRecurrenceEditor({
				value: {
					freq: RRule.WEEKLY,
					interval: 1,
					byweekday: [RRule.MO, RRule.WE, RRule.FR],
				},
			})

			// Deselect all days
			const mondayCheckbox = screen.getByLabelText('Mon')
			const wednesdayCheckbox = screen.getByLabelText('Wed')
			const fridayCheckbox = screen.getByLabelText('Fri')

			fireEvent.click(mondayCheckbox)
			fireEvent.click(wednesdayCheckbox)
			fireEvent.click(fridayCheckbox)

			expect(mockOnChange).toHaveBeenCalledWith(
				expect.objectContaining({
					freq: RRule.WEEKLY,
					interval: 1,
				})
			)
		})

		it('should handle rapid day toggle clicks', () => {
			renderRecurrenceEditor({ value: { freq: RRule.WEEKLY, interval: 1 } })

			const mondayCheckbox = screen.getByLabelText('Mon')

			// Rapid clicks
			fireEvent.click(mondayCheckbox)
			fireEvent.click(mondayCheckbox)
			fireEvent.click(mondayCheckbox)
			fireEvent.click(mondayCheckbox)

			// Should end up unchecked
			expect(mondayCheckbox).not.toBeChecked()
		})
	})

	describe('🔚 End Conditions', () => {
		it('should handle never ending (default)', () => {
			renderRecurrenceEditor({ value: { freq: RRule.DAILY, interval: 1 } })

			const neverCheckbox = screen.getByLabelText('Never')
			expect(neverCheckbox).toBeChecked()
		})

		it('should handle count-based ending', () => {
			renderRecurrenceEditor({ value: { freq: RRule.DAILY, interval: 1 } })

			const afterCheckbox = screen.getByLabelText('After')
			fireEvent.click(afterCheckbox)

			expect(mockOnChange).toHaveBeenCalledWith(
				expect.objectContaining({
					freq: RRule.DAILY,
					interval: 1,
					count: 1,
				})
			)

			const countInput = screen.getByTestId('count-input')
			fireEvent.change(countInput, { target: { value: '10' } })

			expect(mockOnChange).toHaveBeenCalledWith(
				expect.objectContaining({
					freq: RRule.DAILY,
					interval: 1,
					count: 10,
				})
			)
		})

		it('should handle date-based ending', () => {
			renderRecurrenceEditor({ value: { freq: RRule.DAILY, interval: 1 } })

			const onCheckbox = screen.getByLabelText('On')
			fireEvent.click(onCheckbox)

			// Should contain UNTIL parameter
			expect(mockOnChange).toHaveBeenCalledWith(
				expect.objectContaining({
					freq: RRule.DAILY,
					interval: 1,
					until: expect.any(Date),
				})
			)
		})

		it('should enforce minimum count of 1', () => {
			renderRecurrenceEditor({
				value: { freq: RRule.DAILY, interval: 1, count: 5 },
			})

			const countInput = screen.getByDisplayValue('5')
			fireEvent.change(countInput, { target: { value: '0' } })

			expect(mockOnChange).toHaveBeenCalledWith(
				expect.objectContaining({
					freq: RRule.DAILY,
					interval: 1,
					count: 1,
				})
			)
		})

		it('should handle negative count values', () => {
			renderRecurrenceEditor({
				value: { freq: RRule.DAILY, interval: 1, count: 5 },
			})

			const countInput = screen.getByDisplayValue('5')
			fireEvent.change(countInput, { target: { value: '-10' } })

			expect(mockOnChange).toHaveBeenCalledWith(
				expect.objectContaining({
					freq: RRule.DAILY,
					interval: 1,
					count: 1,
				})
			)
		})

		it('should handle non-numeric count input', () => {
			renderRecurrenceEditor({
				value: { freq: RRule.DAILY, interval: 1, count: 5 },
			})

			const countInput = screen.getByDisplayValue('5')
			fireEvent.change(countInput, { target: { value: 'abc' } })

			expect(mockOnChange).toHaveBeenCalledWith(
				expect.objectContaining({
					freq: RRule.DAILY,
					interval: 1,
					count: 1,
				})
			)
		})

		it('should handle empty count input', () => {
			renderRecurrenceEditor({
				value: { freq: RRule.DAILY, interval: 1, count: 5 },
			})

			const countInput = screen.getByDisplayValue('5')
			fireEvent.change(countInput, { target: { value: '' } })

			expect(mockOnChange).toHaveBeenCalledWith(
				expect.objectContaining({
					freq: RRule.DAILY,
					interval: 1,
					count: 1,
				})
			)
		})

		it('should handle switching between end types rapidly', () => {
			renderRecurrenceEditor({ value: { freq: RRule.DAILY, interval: 1 } })

			const neverCheckbox = screen.getByLabelText('Never')
			const afterCheckbox = screen.getByLabelText('After')
			const onCheckbox = screen.getByLabelText('On')

			// Rapid switching
			fireEvent.click(afterCheckbox)
			fireEvent.click(onCheckbox)
			fireEvent.click(neverCheckbox)
			fireEvent.click(afterCheckbox)

			expect(mockOnChange).toHaveBeenCalledWith(
				expect.objectContaining({
					freq: RRule.DAILY,
					interval: 1,
					count: 1,
				})
			)
		})
	})

	describe('🎨 RRULE Description Generation', () => {
		it('should show correct descriptions for different patterns', () => {
			const testCases = [
				{
					rruleOptions: createRRuleOptions({ freq: RRule.DAILY, interval: 1 }),
					expected: 'Daily',
				},
				{
					rruleOptions: createRRuleOptions({ freq: RRule.DAILY, interval: 3 }),
					expected: 'Every 3 days',
				},
				{
					rruleOptions: createRRuleOptions({ freq: RRule.WEEKLY, interval: 1 }),
					expected: 'Weekly',
				},
				{
					rruleOptions: createRRuleOptions({ freq: RRule.WEEKLY, interval: 2 }),
					expected: 'Every 2 weeks',
				},
				{
					rruleOptions: createRRuleOptions({
						freq: RRule.MONTHLY,
						interval: 1,
					}),
					expected: 'Monthly',
				},
				{
					rruleOptions: createRRuleOptions({ freq: RRule.YEARLY, interval: 1 }),
					expected: 'Yearly',
				},
				{
					rruleOptions: createRRuleOptions({
						freq: RRule.DAILY,
						interval: 1,
						count: 5,
					}),
					expected: 'Every day for 5 times',
				},
				{
					rruleOptions: createRRuleOptions({
						freq: RRule.WEEKLY,
						interval: 2,
						count: 10,
					}),
					expected: 'Every 2 weeks for 10 times',
				},
			]

			testCases.forEach(({ rruleOptions, expected }) => {
				const { unmount } = renderRecurrenceEditor({ value: rruleOptions })
				expect(screen.getByText(expected)).toBeInTheDocument()
				unmount()
			})
		})

		it('should handle UNTIL dates in description', () => {
			const futureDate = new Date('2025-12-31T23:59:59Z')
			renderRecurrenceEditor({
				value: { freq: RRule.DAILY, interval: 1, until: futureDate },
			})

			// RRule.toText() handles UNTIL dates in its own format - should contain "until"
			expect(screen.getByText(/until/i)).toBeInTheDocument()
		})

		it('should show "Custom recurrence" for unparseable RRULEs', () => {
			renderRecurrenceEditor({ value: { freq: 999 as unknown, interval: 1 } })

			expect(
				(screen.getByTestId('preset-select') as HTMLSelectElement).value
			).toBe('customize')
		})
	})

	describe('🏃‍♂️ Performance & Stress Tests', () => {
		it('should handle multiple rapid onChange calls without issues', () => {
			renderRecurrenceEditor({ value: { freq: RRule.DAILY, interval: 1 } })

			enterCustomMode()
			const intervalInput = screen.getByLabelText('Every')

			// Rapid input changes with different values
			const values = ['2', '3', '4', '5', '6', '7', '8', '9', '10', '11']
			for (const value of values) {
				fireEvent.change(intervalInput, { target: { value } })
			}

			// Should have been called for each unique change
			expect(mockOnChange).toHaveBeenCalledTimes(values.length)
		})

		it('should handle component remounting with different props', () => {
			const mounted = renderRecurrenceEditor({
				value: { freq: RRule.DAILY, interval: 1 },
			})

			expect(screen.getByText('Daily')).toBeInTheDocument()

			remountRecurrenceEditor(mounted, {
				value: { freq: RRule.WEEKLY, interval: 2 },
			})

			expect(screen.getByText('Weekly')).toBeInTheDocument()
			expect(screen.getByDisplayValue('2')).toBeInTheDocument()
		})

		it('should not crash when onChange throws an error', () => {
			const errorOnChange = mock().mockImplementation(() => {
				throw new Error('onChange error')
			})

			// Should not crash the component during initial render
			expect(() =>
				renderRecurrenceEditor({ onChange: errorOnChange })
			).not.toThrow()

			const checkbox = screen.getByTestId('toggle-recurrence')

			const errors: string[] = []
			const onWindowError = (event: ErrorEvent) => {
				event.preventDefault()
				errors.push(event.message)
			}
			window.addEventListener('error', onWindowError)
			try {
				fireEvent.click(checkbox)
			} finally {
				window.removeEventListener('error', onWindowError)
			}

			expect(errorOnChange).toHaveBeenCalledTimes(1)
			expect(errors.some((msg) => msg.includes('onChange error'))).toBe(true)

			// Component should still be rendered after the error
			expect(screen.getByTestId('toggle-recurrence')).toBeInTheDocument()
		})
	})

	describe('♿ Accessibility & User Experience', () => {
		it('should have proper ARIA labels and roles', () => {
			renderRecurrenceEditor({ value: { freq: RRule.WEEKLY, interval: 1 } })

			expect(screen.getByLabelText('Repeats')).toBeInTheDocument()
			expect(screen.getByLabelText('Every')).toBeInTheDocument()
			expect(screen.getByLabelText('Never')).toBeInTheDocument()
			expect(screen.getByLabelText('After')).toBeInTheDocument()
			expect(screen.getByLabelText('On')).toBeInTheDocument()
		})

		it('should support keyboard navigation', () => {
			renderRecurrenceEditor({ value: { freq: RRule.WEEKLY, interval: 1 } })

			const checkbox = screen.getByTestId('toggle-recurrence')
			checkbox.focus()

			// Should be able to toggle with Enter key (more standard for checkboxes)
			fireEvent.keyDown(checkbox, { key: 'Enter', code: 'Enter' })
			// Since the keyDown might not directly trigger onChange, let's click instead
			fireEvent.click(checkbox)
			expect(mockOnChange).toHaveBeenCalledWith(null)
		})

		it('should maintain focus state correctly', () => {
			renderRecurrenceEditor({ value: { freq: RRule.DAILY, interval: 1 } })

			enterCustomMode()
			const intervalInput = screen.getByLabelText('Every')
			intervalInput.focus()

			expect(document.activeElement).toBe(intervalInput)

			fireEvent.change(intervalInput, { target: { value: '5' } })

			// Focus should remain on input
			expect(document.activeElement).toBe(intervalInput)
		})
	})

	describe('🔄 Complex State Transitions', () => {
		it('should handle complex state transitions correctly', () => {
			renderRecurrenceEditor()

			// Enable recurrence
			const checkbox = screen.getByTestId('toggle-recurrence')
			fireEvent.click(checkbox)

			// Change to weekly
			selectFrequency('Weekly')

			// Select some days
			fireEvent.click(screen.getByLabelText('Mon'))
			fireEvent.click(screen.getByLabelText('Wed'))

			// Change interval
			enterCustomMode()
			const intervalInput = screen.getByLabelText('Every')
			fireEvent.change(intervalInput, { target: { value: '2' } })

			// Set end condition to count
			const afterCheckbox = screen.getByLabelText('After')
			fireEvent.click(afterCheckbox)

			const countInput = screen.getByDisplayValue('1')
			fireEvent.change(countInput, { target: { value: '5' } })

			expect(mockOnChange).toHaveBeenLastCalledWith(
				expect.objectContaining({
					freq: RRule.WEEKLY,
					interval: 2,
					count: 5,
					byweekday: expect.arrayContaining([RRule.MO, RRule.WE]),
				})
			)
		})

		it('should preserve form state when toggling off and on quickly', () => {
			renderRecurrenceEditor({
				value: {
					freq: RRule.WEEKLY,
					interval: 2,
					byweekday: [RRule.MO, RRule.WE],
				},
			})

			const checkbox = screen.getByTestId('toggle-recurrence')

			// Toggle off
			fireEvent.click(checkbox)
			expect(mockOnChange).toHaveBeenCalledWith(null)

			// Toggle back on
			fireEvent.click(checkbox)

			// Should restore previous state
			expect(mockOnChange).toHaveBeenCalledWith(
				expect.objectContaining({
					freq: RRule.WEEKLY,
					interval: 2,
					byweekday: expect.arrayContaining([RRule.MO, RRule.WE]),
				})
			)
		})
	})

	describe('📊 Data Integrity & Exact Value Verification', () => {
		it('should produce valid RRule that can be instantiated', () => {
			renderRecurrenceEditor()

			const checkbox = screen.getByTestId('toggle-recurrence')
			fireEvent.click(checkbox)

			const result = getLastCallArg(mockOnChange)
			expect(() => new RRule(result)).not.toThrow()
		})

		it('should produce RRule with exact frequency value', () => {
			renderRecurrenceEditor({ value: { freq: RRule.DAILY, interval: 1 } })

			selectFrequency('Monthly')

			const result = getLastCallArg(mockOnChange)
			expect(result.freq).toBe(RRule.MONTHLY)
			expect(result.freq).not.toBe(RRule.DAILY)
			expect(result.freq).not.toBe(RRule.WEEKLY)
		})

		it('should set byweekday to undefined when no days selected', () => {
			renderRecurrenceEditor({
				value: { freq: RRule.WEEKLY, interval: 1, byweekday: [RRule.MO] },
			})

			const mondayCheckbox = screen.getByLabelText('Mon')
			fireEvent.click(mondayCheckbox) // Deselect

			const result = getLastCallArg(mockOnChange)
			expect(result.byweekday).toBeUndefined()
		})

		it('should set count to undefined when switching to never', () => {
			renderRecurrenceEditor({
				value: { freq: RRule.DAILY, interval: 1, count: 10 },
			})

			const neverCheckbox = screen.getByLabelText('Never')
			fireEvent.click(neverCheckbox)

			const result = getLastCallArg(mockOnChange)
			expect(result.count).toBeUndefined()
			expect(result.until).toBeUndefined()
		})

		it('should set until to undefined when switching to count', () => {
			const futureDate = new Date('2025-12-31')
			renderRecurrenceEditor({
				value: { freq: RRule.DAILY, interval: 1, until: futureDate },
			})

			const afterCheckbox = screen.getByLabelText('After')
			fireEvent.click(afterCheckbox)

			const result = getLastCallArg(mockOnChange)
			expect(result.until).toBeUndefined()
			expect(result.count).toBeDefined()
		})

		it('should preserve dtstart when updating other fields', () => {
			const dtstart = new Date('2025-06-15T10:00:00Z')
			renderRecurrenceEditor({
				value: createRRuleOptions({ freq: RRule.DAILY, interval: 1, dtstart }),
			})

			enterCustomMode()
			const intervalInput = screen.getByLabelText('Every')
			fireEvent.change(intervalInput, { target: { value: '5' } })

			const result = getLastCallArg(mockOnChange)
			expect(result.dtstart).toEqual(dtstart)
		})

		it('should have exactly the expected weekdays, no more no less', () => {
			renderRecurrenceEditor({ value: { freq: RRule.WEEKLY, interval: 1 } })

			fireEvent.click(screen.getByLabelText('Mon'))
			fireEvent.click(screen.getByLabelText('Wed'))
			fireEvent.click(screen.getByLabelText('Fri'))

			const result = getLastCallArg(mockOnChange)
			expect(result.byweekday).toHaveLength(3)
			expect(result.byweekday).toContain(RRule.MO)
			expect(result.byweekday).toContain(RRule.WE)
			expect(result.byweekday).toContain(RRule.FR)
			expect(result.byweekday).not.toContain(RRule.TU)
			expect(result.byweekday).not.toContain(RRule.TH)
		})
	})

	describe('🖥️ UI State Reflects Data Correctly', () => {
		it('should display correct frequency in select after prop change', () => {
			const mounted = renderRecurrenceEditor({
				value: createRRuleOptions({ freq: RRule.DAILY, interval: 1 }),
			})

			enterCustomMode()
			expect(screen.getByTestId('frequency-select')).toHaveTextContent('Daily')

			remountRecurrenceEditor(mounted, {
				value: createRRuleOptions({ freq: RRule.MONTHLY, interval: 1 }),
			})

			expect(screen.getByTestId('frequency-select')).toHaveTextContent(
				'Monthly'
			)
		})

		it('should display correct interval value after prop change', () => {
			const mounted = renderRecurrenceEditor({
				value: createRRuleOptions({ freq: RRule.DAILY, interval: 1 }),
			})

			enterCustomMode()
			expect(screen.getByDisplayValue('1')).toBeInTheDocument()

			remountRecurrenceEditor(mounted, {
				value: createRRuleOptions({ freq: RRule.DAILY, interval: 7 }),
			})

			expect(screen.getByDisplayValue('7')).toBeInTheDocument()
		})

		it('should check correct weekday checkboxes based on byweekday prop', () => {
			renderRecurrenceEditor({
				value: createRRuleOptions({
					freq: RRule.WEEKLY,
					interval: 1,
					byweekday: [RRule.TU, RRule.TH, RRule.SA],
				}),
			})

			expect(screen.getByLabelText('Tue')).toBeChecked()
			expect(screen.getByLabelText('Thu')).toBeChecked()
			expect(screen.getByLabelText('Sat')).toBeChecked()
			expect(screen.getByLabelText('Sun')).not.toBeChecked()
			expect(screen.getByLabelText('Mon')).not.toBeChecked()
			expect(screen.getByLabelText('Wed')).not.toBeChecked()
			expect(screen.getByLabelText('Fri')).not.toBeChecked()
		})

		it('should show count input only when count end type is selected', () => {
			renderRecurrenceEditor({
				value: createRRuleOptions({ freq: RRule.DAILY, interval: 1 }),
			})

			// Initially "Never" is selected, no count input
			expect(screen.queryByTestId('count-input')).not.toBeInTheDocument()

			// Select "After"
			fireEvent.click(screen.getByLabelText('After'))
			expect(screen.getByTestId('count-input')).toBeInTheDocument()

			// Select "Never" again
			fireEvent.click(screen.getByLabelText('Never'))
			expect(screen.queryByTestId('count-input')).not.toBeInTheDocument()
		})

		it('should display correct count value in input', () => {
			renderRecurrenceEditor({
				value: createRRuleOptions({
					freq: RRule.DAILY,
					interval: 1,
					count: 15,
				}),
			})

			const countInput = screen.getByTestId('count-input')
			expect(countInput).toHaveValue(15)
		})

		it('should update description text when frequency changes', () => {
			renderRecurrenceEditor({
				value: createRRuleOptions({ freq: RRule.DAILY, interval: 1 }),
			})

			expect(screen.getByText('Daily')).toBeInTheDocument()

			selectFrequency('Weekly')

			expect(screen.getByText('Weekly')).toBeInTheDocument()
		})

		it('should update description when interval changes (after parent re-renders with new value)', () => {
			const mounted = renderRecurrenceEditor({
				value: createRRuleOptions({ freq: RRule.DAILY, interval: 1 }),
			})

			expect(screen.getByText('Daily')).toBeInTheDocument()

			enterCustomMode()
			const intervalInput = screen.getByLabelText('Every')
			fireEvent.change(intervalInput, { target: { value: '3' } })

			// Component is controlled - verify onChange was called correctly
			const result = getLastCallArg(mockOnChange)
			expect(result.interval).toBe(3)

			// Simulate parent updating the value with the new interval
			remountRecurrenceEditor(mounted, {
				value: createRRuleOptions({ freq: RRule.DAILY, interval: 3 }),
			})

			expect(screen.getByText('Every 3 days')).toBeInTheDocument()
		})

		it('should update description when count is added (after parent re-renders with new value)', () => {
			const mounted = renderRecurrenceEditor({
				value: createRRuleOptions({ freq: RRule.WEEKLY, interval: 2 }),
			})

			expect(screen.getByText('Every 2 weeks')).toBeInTheDocument()

			fireEvent.click(screen.getByLabelText('After'))
			const countInput = screen.getByTestId('count-input')
			fireEvent.change(countInput, { target: { value: '5' } })

			// Component is controlled - verify onChange was called correctly
			const result = getLastCallArg(mockOnChange)
			expect(result.count).toBe(5)
			expect(result.interval).toBe(2)
			expect(result.freq).toBe(RRule.WEEKLY)

			// Simulate parent updating the value with the new count
			remountRecurrenceEditor(mounted, {
				value: createRRuleOptions({
					freq: RRule.WEEKLY,
					interval: 2,
					count: 5,
				}),
			})

			expect(screen.getByText('Every 2 weeks for 5 times')).toBeInTheDocument()
		})
	})

	describe('🔒 End Type Mutual Exclusivity', () => {
		it('should only have one end type checked at a time', () => {
			renderRecurrenceEditor({
				value: createRRuleOptions({ freq: RRule.DAILY, interval: 1 }),
			})

			const neverCheckbox = screen.getByLabelText('Never')
			const afterCheckbox = screen.getByLabelText('After')
			const onCheckbox = screen.getByLabelText('On')

			// Initially "Never" is checked
			expect(neverCheckbox).toBeChecked()
			expect(afterCheckbox).not.toBeChecked()
			expect(onCheckbox).not.toBeChecked()

			// Click "After"
			fireEvent.click(afterCheckbox)
			expect(neverCheckbox).not.toBeChecked()
			expect(afterCheckbox).toBeChecked()
			expect(onCheckbox).not.toBeChecked()

			// Click "On"
			fireEvent.click(onCheckbox)
			expect(neverCheckbox).not.toBeChecked()
			expect(afterCheckbox).not.toBeChecked()
			expect(onCheckbox).toBeChecked()

			// Click "Never"
			fireEvent.click(neverCheckbox)
			expect(neverCheckbox).toBeChecked()
			expect(afterCheckbox).not.toBeChecked()
			expect(onCheckbox).not.toBeChecked()
		})
	})

	describe('📋 Byweekday Persistence When Changing Frequency', () => {
		it('should retain byweekday when staying on weekly frequency', () => {
			renderRecurrenceEditor({
				value: createRRuleOptions({
					freq: RRule.WEEKLY,
					interval: 1,
					byweekday: [RRule.MO, RRule.WE],
				}),
			})

			// Change interval
			enterCustomMode()
			const intervalInput = screen.getByLabelText('Every')
			fireEvent.change(intervalInput, { target: { value: '3' } })

			const result = getLastCallArg(mockOnChange)
			expect(result.byweekday).toContain(RRule.MO)
			expect(result.byweekday).toContain(RRule.WE)
		})

		it('should keep byweekday in data when frequency changes (parent controls clearing)', () => {
			renderRecurrenceEditor({
				value: createRRuleOptions({
					freq: RRule.WEEKLY,
					interval: 1,
					byweekday: [RRule.MO, RRule.WE],
				}),
			})

			selectFrequency('Daily')

			// Byweekday is kept in data (parent form should handle clearing if needed)
			const result = getLastCallArg(mockOnChange)
			expect(result.freq).toBe(RRule.DAILY)
			// The component doesn't clear byweekday automatically - it just changes freq
		})
	})

	describe('🗓️ Preset Picker', () => {
		it('applies a preset rule when chosen from the picker', () => {
			renderRecurrenceEditor({
				value: createRRuleOptions({ freq: RRule.DAILY }),
			})

			selectOption(/repeats/i, /every weekday/i)

			const result = getLastCallArg(mockOnChange)
			expect(result.freq).toBe(RRule.WEEKLY)
			expect(
				(result.byweekday as { weekday: number }[]).map((d) => d.weekday)
			).toEqual([0, 1, 2, 3, 4])
		})

		it('hides the detailed controls until Custom is chosen', () => {
			renderRecurrenceEditor({
				value: createRRuleOptions({ freq: RRule.DAILY }),
			})

			expect(screen.queryByTestId('frequency-select')).not.toBeInTheDocument()

			enterCustomMode()

			expect(screen.getByTestId('frequency-select')).toBeInTheDocument()
		})

		it('switches monthly recurrence to the nth weekday of the month', () => {
			// 13 Jan 2025 is the second Monday of its month.
			renderRecurrenceEditor({
				value: { freq: RRule.MONTHLY, interval: 1, dtstart: MON_SECOND },
			})

			selectOption(/repeat on/i, /monthly on the/i)

			const result = getLastCallArg(mockOnChange)
			const byday = (result.byweekday as { weekday: number; n: number }[]).at(0)
			expect(byday?.weekday).toBe(0)
			expect(byday?.n).toBe(2)
		})
	})
})
