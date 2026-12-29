export type FeatureCopy = {
  number: string;
  title: string;
  text: string;
  bullets: [string, string];
};

export type Messages = {
  meta: { title: string; description: string };
  discovery: {
    catalogNames: Readonly<Record<string, string>>;
    legalTitle: string;
    /** One page speaks both languages, so both files have the same title. */
    notFoundTitle: string;
    language: string;
    homeLabel: string;
    supportedProducts: string;
    operatingSystem: string;
    processorRequirements: string;
    summary: string;
  };
  a11y: { skip: string; primaryNav: string; footerNav: string; toggleTheme: string };
  nav: {
    brand: string;
    features: string;
    privacy: string;
    install: string;
    faq: string;
    star: string;
    download: string;
    switchTo: string;
    switchLabel: string;
  };
  hero: {
    eyebrow: string;
    line1: string;
    line2: string;
    lead: string;
    cta: string;
    requirements: string;
    demoLabel: string;
    demoHint: string;
    demoTitle: string;
    demoSummary: string;
  };
  /** Values come from `content/facts.ts`; a unit given here replaces the fact's unit (translated words). */
  stats: Array<{ fact: string; label: string; caption: string; unit?: string }>;
  manifesto: string;
  demo: { placeholder: string; simulation: string };
  features: {
    record: FeatureCopy & { demoLabel: string; note: string };
    correct: FeatureCopy & {
      compare: string;
      you: string;
      ai: string;
      heading: string;
      pillBefore: string;
      pillAfter: string;
      removed: string;
      added: string;
      restore: string;
      keep: string;
      hint: string;
    };
    dictate: FeatureCopy & { doc: string; output: string; start: string; note: string };
  };
  around: {
    eyebrow: string;
    title: string;
    text: string;
    launcherLabel: string;
    performance: Array<{ fact: string; label: string; caption: string }>;
    files: {
      label: string;
      tabFiles: string;
      tabPaths: string;
      note: string;
      open: string;
      reveal: string;
    };
    clipboard: {
      label: string;
      tag: string;
      all: string;
      text: string;
      links: string;
      note: string;
    };
  };
  privacy: {
    eyebrow: string;
    title: string;
    items: Array<{ label: string; title: string; text: string }>;
    source: string;
    telemetry: string;
  };
  install: {
    eyebrow: string;
    title: string;
    download: string;
    beta: string;
    allReleases: string;
    steps: Array<{ title: string; text: string }>;
    gatekeeperLead: string;
    gatekeeperText: string;
    checksum: string;
  };
  faq: { eyebrow: string; title: string; items: Array<{ question: string; answer: string }> };
  footer: {
    license: string;
    github: string;
    releases: string;
    notices: string;
    privacy: string;
    legal: string;
  };
  legal: {
    title: string;
    description: string;
    eyebrow: string;
    intro: string;
    sections: Array<{ heading: string; text: string }>;
    notices: string;
    back: string;
  };
  notFound: { title: string; text: string; home: string };
};
