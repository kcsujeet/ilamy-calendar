import type { CalendarSlotProps } from '@ilamy/calendar'
import * as stylex from '@stylexjs/stylex'

export const stylexStyles = stylex.create({
	root: {
		borderRadius: 12,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: '#cbd5e1',
		padding: 12,
		backgroundColor: '#f8fafc',
	},
	eventBar: {
		borderRadius: 8,
		fontWeight: 600,
	},
	header: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		flexWrap: 'wrap',
		gap: 8,
	},
	group: {
		display: 'flex',
		alignItems: 'center',
		gap: 6,
	},
	btn: {
		padding: '6px 12px',
		borderRadius: 8,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: '#cbd5e1',
		backgroundColor: '#ffffff',
		color: '#0f172a',
		fontSize: 13,
		fontWeight: 500,
		cursor: 'pointer',
	},
	primaryBtn: {
		padding: '6px 12px',
		borderRadius: 8,
		borderWidth: 0,
		backgroundColor: '#0284c7',
		color: '#ffffff',
		fontSize: 13,
		fontWeight: 600,
		cursor: 'pointer',
	},
	title: {
		fontSize: 16,
		fontWeight: 600,
		color: '#0f172a',
	},
	dialogOverlay: {
		position: 'fixed',
		inset: 0,
		zIndex: 50,
		backgroundColor: 'rgba(15, 23, 42, 0.45)',
	},
	dialogContent: {
		position: 'fixed',
		top: '50%',
		left: '50%',
		transform: 'translate(-50%, -50%)',
		zIndex: 50,
		width: '100%',
		maxWidth: 400,
		backgroundColor: '#ffffff',
		borderRadius: 12,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: '#cbd5e1',
		padding: 20,
	},
})

const rootStyle = stylex.props(stylexStyles.root)

export const stylexSlotProps: CalendarSlotProps = {
	root: {
		className: rootStyle.className,
		style: {
			...(rootStyle.style as Record<string, string | number> | undefined),
			'--ilamy-background': '#ffffff',
			'--ilamy-foreground': '#0f172a',
			'--ilamy-card': '#f8fafc',
			'--ilamy-muted': '#e2e8f0',
			'--ilamy-border': '#cbd5e1',
			'--ilamy-primary': '#0284c7',
			'--ilamy-primary-foreground': '#ffffff',
			'--ilamy-radius': '8px',
		},
	},
	eventBar: {
		className: stylex.props(stylexStyles.eventBar).className,
	},
}
