import { iconPaths, type IconName } from '../../data/iconPaths'

export function Icon({ name }: { name: IconName }) {
  return (
    <svg
      className="ic"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {iconPaths[name]}
    </svg>
  )
}
