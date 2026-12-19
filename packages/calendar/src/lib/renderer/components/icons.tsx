/** @jsxImportSource preact */
import type { ComponentChildren } from 'preact'

interface IconProps {
	size?: number
	opacity?: number
}

interface IconSvgProps extends IconProps {
	children: ComponentChildren
}

const IconSvg = ({ size = 16, opacity, children }: IconSvgProps) => (
	<svg
		aria-hidden="true"
		fill="none"
		height={size}
		stroke="currentColor"
		stroke-linecap="round"
		stroke-linejoin="round"
		stroke-width="2"
		style={opacity !== undefined ? { opacity } : undefined}
		viewBox="0 0 24 24"
		width={size}
	>
		{children}
	</svg>
)

export const ChevronLeftIcon = ({ size = 16 }: IconProps) => (
	<IconSvg size={size}>
		<path d="m15 18-6-6 6-6" />
	</IconSvg>
)

export const ChevronRightIcon = ({ size = 16 }: IconProps) => (
	<IconSvg size={size}>
		<path d="m9 18 6-6-6-6" />
	</IconSvg>
)

export const ChevronDownIcon = ({ size = 16, opacity = 0.5 }: IconProps) => (
	<IconSvg opacity={opacity} size={size}>
		<path d="m6 9 6 6 6-6" />
	</IconSvg>
)

export const PlusIcon = ({ size = 16 }: IconProps) => (
	<IconSvg size={size}>
		<path d="M5 12h14" />
		<path d="M12 5v14" />
	</IconSvg>
)

export const DownloadIcon = ({ size = 16 }: IconProps) => (
	<IconSvg size={size}>
		<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
		<polyline points="7 10 12 15 17 10" />
		<line x1="12" x2="12" y1="15" y2="3" />
	</IconSvg>
)

export const CloseIcon = ({ size = 16 }: IconProps) => (
	<IconSvg size={size}>
		<path d="M18 6 6 18" />
		<path d="m6 6 12 12" />
	</IconSvg>
)

export const MoreHorizontalIcon = ({ size = 16 }: IconProps) => (
	<IconSvg size={size}>
		<circle cx="12" cy="12" r="1" />
		<circle cx="19" cy="12" r="1" />
		<circle cx="5" cy="12" r="1" />
	</IconSvg>
)

export const CalendarCheckIcon = ({ size = 16 }: IconProps) => (
	<IconSvg size={size}>
		<path d="M8 2v4" />
		<path d="M16 2v4" />
		<rect height="18" rx="2" width="18" x="3" y="4" />
		<path d="M3 10h18" />
		<path d="m9 16 2 2 4-4" />
	</IconSvg>
)

export const SquareIcon = ({ size = 16 }: IconProps) => (
	<IconSvg size={size}>
		<rect height="18" rx="2" width="18" x="3" y="3" />
	</IconSvg>
)

export const Columns3Icon = ({ size = 16 }: IconProps) => (
	<IconSvg size={size}>
		<rect height="18" rx="2" width="18" x="3" y="3" />
		<path d="M9 3v18" />
		<path d="M15 3v18" />
	</IconSvg>
)

export const Grid3x3Icon = ({ size = 16 }: IconProps) => (
	<IconSvg size={size}>
		<rect height="18" rx="2" width="18" x="3" y="3" />
		<path d="M3 9h18" />
		<path d="M3 15h18" />
		<path d="M9 3v18" />
		<path d="M15 3v18" />
	</IconSvg>
)

export const Grid2x2Icon = ({ size = 16 }: IconProps) => (
	<IconSvg size={size}>
		<path d="M12 3v18" />
		<path d="M3 12h18" />
		<rect height="18" rx="2" width="18" x="3" y="3" />
	</IconSvg>
)

export const ListIcon = ({ size = 16 }: IconProps) => (
	<IconSvg size={size}>
		<path d="M3 12h.01" />
		<path d="M3 18h.01" />
		<path d="M3 6h.01" />
		<path d="M8 12h13" />
		<path d="M8 18h13" />
		<path d="M8 6h13" />
	</IconSvg>
)

export const CheckIcon = ({ size = 16 }: IconProps) => (
	<IconSvg size={size}>
		<path d="M20 6 9 17l-5-5" />
	</IconSvg>
)
