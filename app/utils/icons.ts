/** Stroke icons on a 24 × 24 grid. */
export const icons = {
  // The seven steps
  research: 'M11 4a7 7 0 1 0 0 14a7 7 0 0 0 0-14M16 16l4.5 4.5',
  qualify: 'M4 17a8 8 0 1 1 16 0M12 17l4-5M7 20h10',
  pains: 'M13 3L5 14h6l-1 7l8-11h-6z',
  rank: 'M5 6h14M5 12h10M5 18h5',
  match: 'M9 7a5 5 0 1 0 0 10a5 5 0 0 0 0-10M15 7a5 5 0 1 1 0 10a5 5 0 0 1 0-10',
  write: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3',
  check: 'M12 3l8 3v6c0 5-3.5 8-8 9c-4.5-1-8-4-8-9V6zM8.5 12l2.5 2.5l4.5-5',
  // Teams
  eye: 'M2.5 12c5-8 14-8 19 0c-5 8-14 8-19 0M12 9.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 0 0 0-5',
  search: 'M11 4a7 7 0 1 0 0 14a7 7 0 0 0 0-14M16 16l4.5 4.5',
  spark: 'M12 3l2 6.5l6.5 2.5l-6.5 2.5L12 21l-2-6.5L3.5 12L10 9.5z',
  globe: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18M3.5 9.5h17M3.5 14.5h17M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
  flag: 'M6 21V4h11l-2.5 4L17 12H6',
  bag: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16',
  // Everything else
  dashboard: 'M4 5h7v6H4zM14 5h6v14h-6zM4 14h7v5H4z',
  list: 'M8 6h12M8 12h12M8 18h12M4 6v.01M4 12v.01M4 18v.01',
  people: 'M9 11a3.5 3.5 0 1 0 0-7a3.5 3.5 0 0 0 0 7M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14.5a6.5 6.5 0 0 1 3.5 5.5',
  mail: 'M4 6h16v12H4zM4 7l8 6l8-6',
  calendar: 'M5 6h14v14H5zM5 11h14M9 3v5M15 3v5',
  key: 'M8 11a4 4 0 1 0 0 8a4 4 0 0 0 0-8M11 12l8-8M16 7l3 3',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9c-4.5-1-8-4-8-9V6z',
  plane: 'M20 4L10 14M20 4l-6 17l-4-7l-7-4z',
  play: 'M8 5l11 7l-11 7z',
  pulse: 'M3 12h4l3-7l4 14l3-7h4',
  clock: 'M12 4a8 8 0 1 0 0 16a8 8 0 0 0 0-16M12 8v4l3 2',
  trophy: 'M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8',
  plus: 'M12 5v14M5 12h14',
  tick: 'M5 12.5l4.5 4.5L19 7',
  next: 'M9 5l7 7l-7 7',
} as const

export type IconName = keyof typeof icons
