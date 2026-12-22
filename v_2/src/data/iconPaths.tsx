import type { ReactNode } from 'react'

/** Trazos SVG (viewBox 24x24) usados por el componente Icon. */
export const iconPaths = {
  dashboard: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </>
  ),
  inbox: (
    <>
      <path d="M4 4h16l2 10v5a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1v-5z" />
      <path d="M2 14h6l2 3h4l2-3h6" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M16 3v4M8 3v4M3 10h18" />
    </>
  ),
  list: (
    <>
      <path d="m3 6 2 2 3-4M11 6h10m-18 6 2 2 3-4M11 12h10m-18 6 2 2 3-4M11 18h10" />
    </>
  ),
  clipboard: (
    <>
      <rect x="5" y="4" width="14" height="18" rx="2" />
      <rect x="9" y="2" width="6" height="4" rx="1" />
      <path d="M9 11h6M9 16h6" />
    </>
  ),
  check: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m8 12 3 3 5-6" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="7" r="3" />
      <path d="M3 21v-3a6 6 0 0 1 12 0v3M17 4a3 3 0 0 1 0 6m2 4a5 5 0 0 1 2 4v3" />
    </>
  ),
  calculator: (
    <>
      <rect x="5" y="2" width="14" height="20" rx="2" />
      <rect x="8" y="5" width="8" height="5" rx="1" />
      <path d="M8 14h1m6 0h1m-8 4h1m6 0h1" />
    </>
  ),
  cart: (
    <>
      <path d="M2 3h3l3 13h11l3-10H6" />
      <circle cx="9" cy="21" r="1.5" />
      <circle cx="18" cy="21" r="1.5" />
    </>
  ),
  heart: (
    <>
      <path d="M20 5a5 5 0 0 0-8 1 5 5 0 0 0-8-1c-4 4 0 9 8 15 8-6 12-11 8-15z" />
    </>
  ),
  megaphone: (
    <>
      <path d="M3 10v4h5l12 5V5L8 10zM8 14l2 6H6l-2-6" />
    </>
  ),
  palette: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="8" cy="8" r="1" />
      <circle cx="14" cy="7" r="1" />
      <circle cx="17" cy="11" r="1" />
      <circle cx="7" cy="14" r="1" />
      <path d="M12 21c-2-3 0-5 3-5h5" />
    </>
  ),
  chart: (
    <>
      <path d="M3 21V3m0 18h18M6 16l5-5 4 3 6-8" />
    </>
  ),
  package: (
    <>
      <path d="M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10M8 5l9 4" />
    </>
  ),
  building: (
    <>
      <rect x="4" y="3" width="16" height="18" rx="1" />
      <path d="M8 7h2m4 0h2M8 11h2m4 0h2M8 15h2m4 0h2M10 21v-3h4v3" />
    </>
  ),
  warehouse: (
    <>
      <path d="M3 10 12 3l9 7v11H3zM7 21V11h10v10m-10-6h10m-10 3h10" />
    </>
  ),
  truck: (
    <>
      <path d="M2 5h13v13H2zM15 9h4l3 4v5h-7z" />
      <circle cx="6" cy="19" r="2" />
      <circle cx="19" cy="19" r="2" />
    </>
  ),
  receipt: (
    <>
      <path d="M5 3h14v19l-4-2-3 2-3-2-4 2zM8 7h8M8 11h8M8 15h5" />
    </>
  ),
  wallet: (
    <>
      <rect x="3" y="5" width="18" height="15" rx="2" />
      <path d="M3 8h18m-5 3h5v5h-5a2.5 2.5 0 0 1 0-5z" />
    </>
  ),
  credit: (
    <>
      <rect x="2" y="5" width="20" height="14" rx="2" />
      <path d="M2 10h20M6 15h5" />
    </>
  ),
  bank: (
    <>
      <path d="m2 8 10-5 10 5zM4 20h16M6 9v9m4-9v9m4-9v9m4-9v9" />
    </>
  ),
  pie: (
    <>
      <path d="M12 3v9h9A9 9 0 1 1 12 3zM15 3a7 7 0 0 1 6 6h-6z" />
    </>
  ),
  code: (
    <>
      <path d="m8 6-6 6 6 6m8-12 6 6-6 6m-2-15-4 18" />
    </>
  ),
  workflow: (
    <>
      <rect x="3" y="3" width="7" height="6" rx="1" />
      <rect x="14" y="15" width="7" height="6" rx="1" />
      <path d="M10 6h7a3 3 0 0 1 0 6H7a3 3 0 0 0 0 6h7" />
    </>
  ),
  headphones: (
    <>
      <path d="M3 13v-2a9 9 0 0 1 18 0v2M3 13h4v7H3zM17 13h4v7h-4zM17 20c0 2-2 2-5 2" />
    </>
  ),
  folder: (
    <>
      <path d="M3 5h7l2 3h9v12H3z" />
    </>
  ),
  shield: (
    <>
      <path d="M12 2l9 4v6c0 5-3 8-9 10-6-2-9-5-9-10V6zM8 12l3 3 5-6" />
    </>
  ),
  gear: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v4m0 12v4M2 12h4m12 0h4M5 5l3 3m8 8 3 3M19 5l-3 3m-8 8-3 3" />
    </>
  ),
  bell: (
    <>
      <path d="M5 16h14l-2-3V9a5 5 0 0 0-10 0v4zM10 20h4" />
    </>
  ),
  plus: (
    <>
      <path d="M12 5v14M5 12h14" />
    </>
  ),
  search: (
    <>
      <circle cx="10" cy="10" r="6" />
      <path d="m15 15 6 6" />
    </>
  ),
  upload: (
    <>
      <path d="M12 16V3m-5 5 5-5 5 5M3 16v5h18v-5" />
    </>
  ),
  download: (
    <>
      <path d="M12 3v13m-5-5 5 5 5-5M3 17v4h18v-4" />
    </>
  ),
  menu: (
    <>
      <path d="M3 6h18M3 12h18M3 18h18" />
    </>
  ),
  mail: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 6 9 7 9-7" />
    </>
  ),
  warning: (
    <>
      <path d="M12 3 2 21h20zM12 9v5m0 3v1" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v6l4 2" />
    </>
  ),
  file: (
    <>
      <path d="M5 2h10l4 4v16H5zM15 2v5h4M8 12h8M8 16h8" />
    </>
  ),
  edit: (
    <>
      <path d="m4 15 13-13 5 5L9 20l-6 1zM14 5l5 5" />
    </>
  ),
  spark: (
    <>
      <path d="m12 2 2.3 6.7L21 11l-6.7 2.3L12 20l-2.3-6.7L3 11l6.7-2.3zM20 2v5m-2.5-2.5h5" />
    </>
  ),
  copy: (
    <>
      <rect x="8" y="8" width="13" height="13" rx="2" />
      <path d="M16 8V3H3v13h5" />
    </>
  ),
  x: (
    <>
      <path d="m6 6 12 12M18 6 6 18" />
    </>
  ),
  moon: (
    <>
      <path d="M20.9 13.3A9 9 0 0 1 10.7 3.1 9 9 0 1 0 20.9 13.3z" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4m0-14.2-1.4 1.4M6.3 17.7l-1.4 1.4" />
    </>
  ),
  chevron: (
    <>
      <path d="m9 18 6-6-6-6" />
    </>
  ),
  kanban: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M9 4v16m6-16v16M5 8h2m4 4h2m4-3h2m0 4h-2" />
    </>
  ),
  table: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M3 9h18M3 14h18M9 4v16" />
    </>
  ),
  gantt: (
    <>
      <path d="M4 4v16h17M7 7h7v3H7zm5 5h8v3h-8zM8 17h5" />
    </>
  ),
} satisfies Record<string, ReactNode>

export type IconName = keyof typeof iconPaths
