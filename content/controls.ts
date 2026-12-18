type Text = { en: string; pl: string };

/**
 * Text of the theme and motion controls. A client component imports this file and not `nav.ts`: the
 * whole of a module goes into the browser bundle, and `nav.ts` holds the logo credits, which name
 * products of the catalogue (the catalogue stays off every published page until ALT-07).
 */
export const controlText = {
  motion: { en: 'Motion', pl: 'Animacje' },
  mOn: { en: 'Motion on', pl: 'Animacje włączone' },
  mPaused: { en: 'Paused', pl: 'Wstrzymane' },
  theme: { en: 'Theme', pl: 'Motyw' },
  tSys: { en: 'System', pl: 'Systemowy' },
  tLight: { en: 'Light', pl: 'Jasny' },
  tDark: { en: 'Dark', pl: 'Ciemny' },
  motionPause: { en: 'Pause motion', pl: 'Wstrzymaj animacje' },
  motionPlay: { en: 'Play motion', pl: 'Wznów animacje' },
  themeSys: { en: 'Theme: system. Change theme', pl: 'Motyw: systemowy. Zmień motyw' },
  themeLight: { en: 'Theme: light. Change theme', pl: 'Motyw: jasny. Zmień motyw' },
  themeDark: { en: 'Theme: dark. Change theme', pl: 'Motyw: ciemny. Zmień motyw' },
  motionOff: {
    en: 'Motion is off in your system settings.',
    pl: 'Animacje są wyłączone w ustawieniach systemu.',
  },
} as const satisfies Record<string, Text>;
