/** Copy reviewed as navigation, a control label, or a status of the page or demo. */
const labelGroups = [
  {
    reason:
      'This text heads a section of a feature page, labels its download link, or frames the date and size that come from the release data.',
    paths: [
      'pages.shared.how',
      'pages.shared.details',
      'pages.shared.leaves',
      'pages.shared.faq',
      'pages.shared.download',
      'pages.shared.released',
    ],
  },
  {
    reason:
      'This text points at the example on the page or says what the example shows. It promises nothing about the app.',
    paths: [
      'pages.dictation.answer',
      'pages.dictation.details.0.title',
      'pages.dictation.details.0.text',
    ],
  },
  {
    reason:
      'This text points at the example on the page or says what the example shows. It promises nothing about the app.',
    paths: [
      'pages.meeting-notes.answer',
      'pages.meeting-notes.steps.*',
      'pages.meeting-notes.details.0.title',
    ],
  },
  {
    reason:
      'This text names a part, a field or a control of the meeting notes window, or belongs to its fictional meeting.',
    paths: ['pages.meeting-notes.demo.*'],
  },
  {
    reason:
      'This text names a part, a field or a control of the dictation simulation, or belongs to its fictional email.',
    paths: [
      'pages.dictation.demo.caption',
      'pages.dictation.demo.window',
      'pages.dictation.demo.to',
      'pages.dictation.demo.recipient',
      'pages.dictation.demo.subjectLabel',
      'pages.dictation.demo.subject',
      'pages.dictation.demo.heardLabel',
      'pages.dictation.demo.hold',
      'pages.dictation.demo.listening',
      'pages.dictation.demo.done',
      'pages.dictation.demo.skip',
      'pages.dictation.demo.replay',
    ],
  },
  {
    reason: 'This text names a card of the page. The statement under it carries the claim.',
    paths: ['pages.launcher.details.0.title', 'pages.launcher.details.1.title'],
  },
  {
    reason:
      'This text names a part, a key or a control of the launcher picture, or belongs to its fictional search.',
    paths: [
      'pages.launcher.demo.caption',
      'pages.launcher.demo.query',
      'pages.launcher.demo.groupFiles',
      'pages.launcher.demo.row1Name',
      'pages.launcher.demo.row1Path',
      'pages.launcher.demo.row2Name',
      'pages.launcher.demo.row2Path',
      'pages.launcher.demo.keyOpen',
      'pages.launcher.demo.open',
      'pages.launcher.demo.keyNext',
      'pages.launcher.demo.next',
      'pages.launcher.demo.skip',
      'pages.launcher.demo.replay',
    ],
  },
  {
    reason:
      'This text labels a number that the page reads from content/facts.ts (panel-open, file-search, memory) with its source and date; tests/unit/launcher.test.ts keeps the numbers and the date from those facts.',
    paths: ['pages.launcher.demo.facts.*'],
  },
  {
    reason: 'This badge names how Lintel supports a catalogue product.',
    paths: ['catalogBadges.*'],
  },
  {
    reason:
      'This line is the caption of the sound band, a decoration that says what Hum does there; the v7 copy deck tags it with the claim record, which content/claims.ts tracks on the message keys.',
    paths: ['band.*'],
  },
  {
    reason:
      'This label names the theme or motion control in the site shell, or explains why the motion control is off.',
    paths: ['controls.*'],
  },
  {
    reason:
      'This line under a menu entry describes the page or feature; the claims it rests on are listed on the same entry in content/nav.ts and checked before the entry is shown. The meeting notes line rests on the `local-first` claim in content/claims.ts and is not in this label.',
    paths: [
      'nav.description.meeting-actions',
      'nav.description.dictation',
      'nav.description.launcher',
      'nav.description.models',
      'nav.description.integrations',
      'nav.description.download',
      'nav.description.changelog',
      'nav.description.vs',
      'nav.description.docs',
      'nav.description.faq',
      'nav.description.privacy',
      'nav.description.security',
      'nav.description.legal',
      'nav.description.about',
      'nav.description.source',
    ],
  },
  {
    reason:
      'This text names a page, a menu group, a column, a control, a language choice, a footer note or a credit in the site shell; the trademark line and the llama.cpp credit follow R24 and ADR 0009.',
    paths: ['shell.*'],
  },
  {
    reason: 'This accessibility label names a page region or navigation control.',
    paths: ['a11y.skip', 'a11y.primaryNav', 'a11y.footerNav', 'a11y.toggleTheme'],
  },
  {
    reason: 'This navigation label names a page section, destination, or language choice.',
    paths: [
      'nav.features',
      'nav.privacy',
      'nav.install',
      'nav.faq',
      'nav.star',
      'nav.download',
      'nav.switchTo',
      'nav.switchLabel',
    ],
  },
  {
    reason: 'This label opens the Mac download link.',
    paths: ['hero.cta'],
  },
  {
    reason: 'This label names the Notes demo for assistive technology.',
    paths: ['hero.demoLabel'],
  },
  {
    reason: 'This hint explains how to navigate the interactive Notes example.',
    paths: ['hero.demoHint'],
  },
  {
    reason: 'This title names the fictional meeting shown in the demo.',
    paths: ['hero.demoTitle'],
  },
  {
    reason: 'This label identifies the space reserved for an interactive example.',
    paths: ['demo.placeholder'],
  },
  {
    reason: 'This label marks the feature section’s position in the sequence.',
    paths: ['features.record.number', 'features.correct.number', 'features.dictate.number'],
  },
  {
    reason: 'This heading names the topic of the feature section.',
    paths: ['features.record.title', 'features.correct.title', 'features.dictate.title'],
  },
  {
    reason: 'This label names the recording demo for assistive technology.',
    paths: ['features.record.demoLabel'],
  },
  {
    reason: 'This label names a control in the comparison demo.',
    paths: ['features.correct.compare', 'features.correct.restore', 'features.correct.keep'],
  },
  {
    reason: 'This label identifies an author, heading, or version in the sample comparison.',
    paths: [
      'features.correct.you',
      'features.correct.ai',
      'features.correct.heading',
      'features.correct.pillBefore',
      'features.correct.pillAfter',
    ],
  },
  {
    reason: 'This status identifies the selected version in the on-page example.',
    paths: ['features.correct.hint'],
  },
  {
    reason: 'This label names the sample destination document.',
    paths: ['features.dictate.doc'],
  },
  {
    reason: 'This button starts the dictation example on the page.',
    paths: ['features.dictate.start'],
  },
  {
    reason: 'This heading introduces the section about other Mac features.',
    paths: ['around.eyebrow'],
  },
  {
    reason: 'This label names the launcher demo for assistive technology.',
    paths: ['around.launcherLabel'],
  },
  {
    reason: 'This label names a tab, panel, or navigation action in the files demo.',
    paths: [
      'around.files.label',
      'around.files.tabFiles',
      'around.files.tabPaths',
      'around.files.open',
      'around.files.reveal',
    ],
  },
  {
    reason: 'This label names the clipboard panel or one of its filters.',
    paths: [
      'around.clipboard.label',
      'around.clipboard.tag',
      'around.clipboard.all',
      'around.clipboard.text',
      'around.clipboard.links',
    ],
  },
  {
    reason: 'This heading identifies the privacy section.',
    paths: ['privacy.eyebrow'],
  },
  {
    reason: 'This link label points to the source repository.',
    paths: ['privacy.source'],
  },
  {
    reason: 'This label identifies the install section, a download link, or a release channel.',
    paths: ['install.eyebrow', 'install.download', 'install.beta', 'install.allReleases'],
  },
  {
    reason: 'This instruction names the installer to download or labels an installation step.',
    paths: [
      'install.steps.0.title',
      'install.steps.0.text',
      'install.steps.1.title',
      'install.steps.2.title',
    ],
  },
  {
    reason: 'This label introduces the first-launch notice or names the checksum field.',
    paths: ['install.gatekeeperLead', 'install.checksum'],
  },
  {
    reason: 'This heading identifies the FAQ section.',
    paths: ['faq.eyebrow', 'faq.title'],
  },
  {
    reason: 'This footer link label names its destination.',
    paths: [
      'footer.license',
      'footer.github',
      'footer.releases',
      'footer.notices',
      'footer.privacy',
      'footer.legal',
    ],
  },
  {
    reason: 'This legal-page label identifies a section or a navigation link.',
    paths: ['legal.eyebrow', 'legal.notices', 'legal.back'],
  },
  {
    reason: 'This error-page label describes the missing page or names the return link.',
    paths: ['notFound.title', 'notFound.text', 'notFound.home'],
  },
  {
    reason: 'This label names a Notes demo region, column, filter, or tab.',
    paths: [
      'demos.ui.window.*',
      'demos.ui.notesLabel.*',
      'demos.ui.thisBlock.*',
      'demos.ui.layer.*',
      'demos.ui.notesLayer.*',
      'demos.ui.cleaned.*',
      'demos.ui.taskCols.0.*',
      'demos.ui.taskCols.1.*',
      'demos.ui.taskCols.2.*',
      'demos.ui.taskCols.3.*',
      'demos.ui.comments.*',
      'demos.ui.history.*',
      'demos.ui.details.*',
      'demos.ui.open.*',
      'demos.ui.resolved.*',
      'demos.ui.all.*',
      'demos.ui.note.*',
      'demos.ui.source.*',
      'demos.ui.language.*',
      'demos.ui.speech.*',
      'demos.ui.notesModel.*',
      'demos.ui.audio.*',
      'demos.ui.keptUntil.*',
      'demos.ui.actions.*',
      'demos.ui.inspector.*',
    ],
  },
  {
    reason: 'This label names a control available in the on-page Notes example.',
    paths: [
      'demos.ui.searchNotes.*',
      'demos.ui.compareVersions.*',
      'demos.ui.copyMarkdown.*',
      'demos.ui.hideContent.*',
      'demos.ui.comment.*',
      'demos.ui.commentBlock.*',
      'demos.ui.newComment.*',
      'demos.ui.writeComment.*',
      'demos.ui.cancel.*',
      'demos.ui.resolve.*',
      'demos.ui.reopen.*',
      'demos.ui.ask.*',
      'demos.ui.compare.*',
      'demos.ui.hideCompare.*',
      'demos.ui.statusRevise.one.*',
      'demos.ui.statusRevise.many.*',
    ],
  },
  {
    reason: 'This label names an app control shown in the Notes example, not clickable here.',
    paths: ['demos.ui.settings.*', 'demos.ui.edit.*', 'demos.ui.outline.*'],
  },
  {
    reason: 'This status describes the on-page Notes example or explains its next control.',
    paths: [
      'demos.ui.noMatch.*',
      'demos.ui.copied.*',
      'demos.ui.noComments.*',
      'demos.ui.notRewritten.*',
      'demos.ui.noRevise.*',
      'demos.ui.agentWriting.*',
      'demos.ui.report.demo.*',
      'demos.ui.liveNew.*',
    ],
  },
  {
    reason: 'This label identifies a date, author, or example value in the Notes demo.',
    paths: [
      'demos.ui.today.*',
      'demos.ui.yesterday.*',
      'demos.ui.revisedBy.*',
      'demos.ui.editedByYou.*',
      'demos.ui.you.*',
      'demos.ui.addedByYou.*',
      'demos.ui.today2.*',
      'demos.ui.noteCount.*',
    ],
  },
  {
    reason:
      'This label names the on-page recording example, one of its tabs, or a playback control.',
    paths: [
      'demos.record.label.*',
      'demos.record.transcript.*',
      'demos.record.notes.*',
      'demos.record.skip.*',
      'demos.record.replay.*',
    ],
  },
  {
    reason: 'This label shows the current playback stage of the recording example.',
    paths: ['demos.record.ready.*', 'demos.record.recording.*'],
  },
  {
    reason: 'This label shows the current stage of the on-page dictation example.',
    paths: [
      'demos.dictate.hud.ready.*',
      'demos.dictate.hud.listening.*',
      'demos.dictate.hud.done.*',
      'demos.dictate.listening.*',
    ],
  },
  {
    reason: 'This label names the sample document or a playback control in the dictation example.',
    paths: [
      'demos.dictate.doc.*',
      'demos.dictate.start.*',
      'demos.dictate.skip.*',
      'demos.dictate.replay.*',
    ],
  },
  {
    reason: 'This label names a region, field, tab, filter, or action in the launcher demo.',
    paths: [
      'demos.panel.searchClipboard.*',
      'demos.panel.clipboardTag.*',
      'demos.panel.suggested.*',
      'demos.panel.recent.*',
      'demos.panel.applications.*',
      'demos.panel.files.*',
      'demos.panel.folder.*',
      'demos.panel.filter.*',
      'demos.panel.all.*',
      'demos.panel.text.*',
      'demos.panel.links.*',
      'demos.panel.results.*',
      'demos.panel.preview.*',
      'demos.panel.clipboardHistory.*',
      'demos.panel.open.*',
      'demos.panel.reveal.*',
      'demos.panel.actions.*',
      'demos.panel.paste.*',
      'demos.panel.copyOnly.*',
      'demos.panel.delete.*',
      'demos.panel.close.*',
      'demos.panel.characters.*',
      'demos.panel.tabFiles.*',
      'demos.panel.tabPaths.*',
      'demos.panel.searchType.*',
      'demos.panel.keyEsc.*',
      'demos.panel.live.*',
      'demos.panel.filesTile.*',
      'demos.panel.clipTile.*',
    ],
  },
  {
    reason:
      'This status reports the launcher example’s current results or offers an instruction within the example.',
    paths: [
      'demos.panel.noClip.*',
      'demos.panel.noClipHint.*',
      'demos.panel.noFolder.*',
      'demos.panel.noFolderHint.*',
      'demos.panel.emptyFolder.*',
      'demos.panel.nothingHere.*',
      'demos.panel.noResults.*',
      'demos.panel.opened.*',
      'demos.panel.revealed.*',
      'demos.panel.pasted.*',
      'demos.panel.deleted.*',
      'demos.panel.confirmDelete.*',
      'demos.panel.resultsOne.*',
      'demos.panel.resultsMany.*',
      'demos.panel.resultsNone.*',
      'demos.panel.hintTry.*',
    ],
  },
] as const;

export const labels = [
  ...labelGroups.flatMap(({ paths, reason }) => paths.map((path) => ({ path, reason }))),
];
