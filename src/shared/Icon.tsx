const paths = {
  owlSeal: 'M4 4.5 8.3 7A9 9 0 0 1 16 7l4-2.5-.6 9.4C19 17.3 16.5 20 12 21c-4.5-1-7-3.7-7.4-7.1ZM6.5 10q3.5-1 5.5 2 2-3 5.5-2M7.7 12.3q1.4 2.2 2.8.2m3 0q1.4 2 2.8-.2M11 15l1 1.5 1-1.5',
  nib: 'm4 20 1.5-6.5L17 2l4 4L9.5 17.5Zm1.5-6.5 4 4M14.5 4.5l4 4M3 22h17',
  caseFile: 'M3 6h7l2 3h9v11H3Zm2-3h7l2 3h5v3M7 13h10m-10 3h7',
  cabinet: 'M4 3h16v18H4Zm0 9h16M9 6h6v3H9Zm0 9h6v3H9Z',
  stamp: 'M7 14c3-1 4-3 3-5a3.5 3.5 0 1 1 4 0c-1 2 0 4 3 5l2 1v3H5v-3ZM4 21h16',
  spark: 'm12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5Z',
  book: 'M4 4h6a3 3 0 0 1 3 3v14a4 4 0 0 0-4-3H4Zm16 0h-4a3 3 0 0 0-3 3v14a4 4 0 0 1 4-3h3Z',
  shuffle: 'm16 3 4 4-4 4M4 17l5-5m-5-5h3l10 10h3m-4-4 4 4-4 4M14 7h6',
  moon: 'M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10Z',
  lantern: 'M10 5V4a2 2 0 0 1 4 0v1M8 5h8m0 14H8m0-14-2 5v5l2 4m8-14 2 5v5l-2 4M8 22h8m-4-12v5m-6-5h12m-12 5h12',
}

export function Icon({ name }: { name: keyof typeof paths }) {
  return <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>
}
