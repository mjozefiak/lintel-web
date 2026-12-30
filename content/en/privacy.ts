import type { PrivacyCopy } from '../privacy';

/**
 * The privacy policy in English, as the owner approved it on 2026-12-19, with the parts of 2026-12-23 on the
 * Claude program, the IP address and the reader's rights (LIN-117). A sentence changes only with the
 * owner's approval. Inline markup: **bold**, `code` and [link](https://…). The claims are `privacy-policy`
 * (the whole page) and one `privacy-*` claim per row of `leave.rows`, in this order.
 */
export const privacy = {
  meta: {
    title: 'Lintel privacy policy | Lintel',
    description:
      'Lintel recognises speech on your Mac. By default, a model on your Mac writes your meeting notes too.',
  },
  eyebrow: 'Privacy',
  title: 'Lintel privacy policy',
  tagline: 'Local first. Your call.',
  updated: 'Last updated: {date}',
  datePlaceholder: '[PUBLICATION DATE]',
  facts: ['Data controller: Mikołaj Józefiak', 'Privacy contact: contact@lintelapp.com'],
  intro: [
    'Lintel recognises speech on your Mac. By default, a model on your Mac writes your meeting notes too.',
    'You can choose an external provider to write meeting notes or tidy up dictated text. These are two separate choices.',
  ],
  stays: {
    heading: 'What stays on your Mac',
    blocks: [
      {
        t: 'h3',
        text: 'Meetings',
      },
      {
        t: 'ul',
        items: [
          'Lintel records your microphone and, if you allow it in macOS, the audio playing on your Mac.',
          'Meeting audio is encrypted while Lintel prepares the transcript. By default, Lintel removes the recording once the transcript is ready.',
          'If you turn on **Keep recordings**, Lintel keeps recordings of finished meetings for 30 days by default. Audio from unfinished meetings has a separate retention period, 7 days by default. If a crash leaves a recording without its meeting, Lintel keeps it encrypted for at least 30 days, then deletes it.',
          'Transcripts, speaker names, titles and notes are stored in an encrypted database. Lintel keeps meetings for 90 days by default. You can change this period or keep meetings until you delete them. Notes you edited or commented on stay in Notes after that, until you delete them.',
        ],
      },
      {
        t: 'h3',
        text: 'Dictation',
      },
      {
        t: 'ul',
        items: [
          'Lintel processes dictation audio in memory. It does not save a recording of your dictation.',
          'Dictation history is on by default. It can contain the original transcript and the tidied text. The default limits are 30 days and 500 entries. If you turn history off, Lintel stops saving new entries and still removes old ones by the same limits. If history was already off before this version, Lintel first tells you in the search window, at least 7 days ahead. Dictations you edited or commented on in Notes stay there longer, until you delete them.',
          'Your personal dictionary is stored separately, in a JSON file on your Mac.',
        ],
      },
      {
        t: 'h3',
        text: 'Notes and clipboard history',
      },
      {
        t: 'ul',
        items: [
          'Your notes, their revisions and comments are stored in an encrypted database.',
          'Clipboard history is encrypted. By default, it keeps up to 1,000 entries and removes entries last used more than 30 days ago.',
          'Lintel skips clipboard items marked as concealed or temporary, and items from apps on your ignore list.',
        ],
      },
      {
        t: 'h3',
        text: 'Search and settings',
      },
      {
        t: 'ul',
        items: [
          'File search keeps a local index of file and folder names. The saved index includes paths.',
          'To improve the order of results, Lintel remembers which files you use and short prefixes of your searches. It keeps a separate record of app activity for suggestions.',
          'Settings are stored in macOS preferences. Window Management keeps layouts and window assignments in local files.',
        ],
      },
      {
        t: 'h3',
        text: 'Where to find your data',
      },
      {
        t: 'p',
        text: 'Feature data is in `~/Library/Application Support/Lintel/Plugins/` and downloaded models are in `~/Library/Application Support/Lintel/Models/`. Lintel also uses `~/Library/Caches/Lintel/`.',
      },
      {
        t: 'p',
        text: 'The encryption keys for meetings, notes, dictation history and clipboard history are kept in your Mac’s login Keychain. If one of these keys is missing, Lintel starts over and deletes the old encrypted file after 30 days.',
      },
      {
        t: 'p',
        text: 'The file index, search ranking database, app activity and personal dictionary are stored separately, without this database encryption.',
      },
      {
        t: 'p',
        text: 'Lintel deletes data past its time limit only while it’s running and the feature is on. If you turn a feature off, its data stays on your disk with no time limit. Use **Erase Data** to delete it.',
      },
    ],
  },
  leave: {
    heading: 'What can leave your Mac, and when',
    head: ['What', 'Where it goes', 'When', 'Who decides', 'How to stop it'],
    rows: [
      [
        'Meeting transcript, speaker names and timestamps',
        'Anthropic, through your Claude Code installation and account',
        'When Claude writes notes for the first time or again, including when Lintel retries by itself or when you change the Claude model, the speakers or your own name while the notes are being written',
        'You choose Claude in Meetings settings',
        'Switch back to **Local**',
      ],
      [
        'Excerpts of the transcript used to identify speakers',
        'Anthropic, through Claude Code',
        'When Claude writes your notes and speaker names are inferred from the conversation',
        'You choose the provider and the speaker-name setting',
        'Turn off **From the conversation** or switch to **Local**',
      ],
      [
        'Drafts of notes for parts of a long meeting',
        'Anthropic, through Claude Code',
        'When Claude combines those drafts into the final notes',
        'You choose the notes provider',
        'Switch to **Local**',
      ],
      [
        'Dictated text and up to 300 characters from the end of the preceding part of the dictation',
        'Anthropic, through Claude Code',
        'When you use Claude to tidy up dictated text',
        'You choose the provider in Dictation settings',
        'Set **Tidy up my text** to **Off** or choose the built-in model',
      ],
      [
        'A short, fixed test message',
        'Anthropic, through Claude Code',
        'When you press **Test** in Meetings settings',
        'You',
        'Skip the test',
      ],
      [
        'A request for a model file: the repository, version, file path and, for resumed downloads, the starting byte',
        'Hugging Face and its download servers',
        'When you download or resume a model',
        'You',
        'Skip or cancel the download',
      ],
      [
        'A request for the list of available updates',
        '`lintelapp.com/appcast.xml`, through Sparkle',
        'When you check manually or allow automatic checks',
        'You',
        'Turn off automatic checks in **Settings → General → Updates** and skip manual checks',
      ],
      [
        'A request for the selected version of Lintel',
        'GitHub Releases',
        'When you download an update or enable automatic downloads',
        'You',
        'Turn off automatic downloads and skip manual downloads',
      ],
      [
        'The address of a web page you open',
        'Lintel’s website, GitHub or Claude’s setup documentation',
        'When you follow an external link in Lintel',
        'You',
        'Leave the link unopened',
      ],
    ],
    blocks: [
      {
        t: 'h3',
        text: 'When you choose Claude',
      },
      {
        t: 'p',
        text: 'Choosing Claude in Settings gives Lintel permission to use it for that feature. Lintel checks your choice again before starting each request containing your text.',
      },
      {
        t: 'p',
        text: 'You do not approve each meeting transcript separately. A retry or a request to regenerate notes can send the transcript again, including one recorded before you chose Claude.',
      },
      {
        t: 'p',
        text: 'The provider receives text. Meeting and dictation audio are processed on your Mac.',
      },
      {
        t: 'p',
        text: 'Added by the Claude program, and it can’t be turned off: your Claude account’s email and ID, installation and session IDs, its version, your system and processor. Versions older than 2.1.353 also add the system version, your shell, the date and the path of an empty temporary folder.',
      },
      {
        t: 'p',
        text: 'Your provider’s terms apply to the text it receives. Switching back to a local model stops future requests to that provider. It cannot recall text already sent.',
      },
      {
        t: 'h3',
        text: 'When you use your own server',
      },
      {
        t: 'p',
        text: 'For dictation, you can choose a model server running on this Mac. Lintel can ask it which models are available and send it dictated text for tidying. The connection accepts local addresses only. The server can pass the text to a cloud model. Your dictated text then leaves this Mac. Lintel warns you when the server says the model runs elsewhere.',
      },
      {
        t: 'p',
        text: 'Check the server’s own settings and privacy policy first. To stop using it, turn off text tidying or choose the built-in model.',
      },
      {
        t: 'h3',
        text: 'When you use another app',
      },
      {
        t: 'p',
        text: 'Lintel can put dictated text on the clipboard and paste it into the app you’re using. It can also paste an item you select from clipboard history.',
      },
      {
        t: 'p',
        text: 'If you export your notes, the destination folder receives Markdown files and a separate file with details such as note titles and open comments.',
      },
      {
        t: 'p',
        text: 'An app or folder you use may sync its contents with another service, so choose the destination carefully.',
      },
      {
        t: 'h3',
        text: 'Who sees your IP address',
      },
      {
        t: 'ul',
        items: [
          'When you open the Lintel website or Lintel checks for updates, the website’s server sees your IP address and basic connection details, such as your browser or app version. Cloudflare hosts the website.',
          'When you download Lintel or an update, GitHub sees the same kind of data. When you download a model, Hugging Face does.',
          'If a connection to the website fails, your browser may send Cloudflare a short error report.',
        ],
      },
      {
        t: 'h3',
        text: 'Google account data',
      },
      {
        t: 'p',
        text: 'This version of Lintel has no direct Google account connection. It does not request Google sign-in, Gmail or Google Calendar permissions through Google’s APIs.',
      },
      {
        t: 'p',
        text: 'You can review and remove permissions you’ve granted to apps in your [Google Account](https://myaccount.google.com/permissions).',
      },
      {
        t: 'p',
        text: 'Lintel’s use of information received from Google APIs will adhere to [Google API Services User Data Policy](https://developers.google.com/terms/api-services-user-data-policy), including the Limited Use requirements. We will use Google account data only for the features you authorise. We will not sell it, use it for advertising or credit scoring, or use it to train or improve local or external models. We will not give our developers or support staff routine access to your Google account data. Before requesting a new type of Google data or using it for a new purpose, we will update this policy and ask for your consent.',
      },
    ],
  },
  rest: [
    {
      heading: 'What Lintel doesn’t do',
      blocks: [
        {
          t: 'ul',
          items: [
            'You don’t need a Lintel account or a sign-up.',
            'Lintel records meeting audio directly on your Mac. It doesn’t need a bot to join your call.',
          ],
        },
      ],
    },
    {
      heading: 'Tell the other people',
      blocks: [
        {
          t: 'p',
          text: 'When you record a meeting, tell the other people. Lintel doesn’t tell them you’re recording: that’s up to you.',
        },
        {
          t: 'p',
          text: 'Lintel reminds you to do it. The reminder is on by default. You can change it in Meetings settings.',
        },
        {
          t: 'p',
          text: 'If you use an external provider for notes, tell them that their words may also be processed by that provider.',
        },
      ],
    },
    {
      heading: 'Your data and your choices',
      blocks: [
        {
          t: 'h3',
          text: 'Delete local data',
        },
        {
          t: 'ul',
          items: [
            '**Meetings.** **Clear Library** removes all meetings except any being recorded or processed. **Delete Kept Recordings** removes saved audio and keeps the transcripts.',
            '**Dictation and Clipboard.** Use **Clear History** in the relevant settings. You can also turn off dictation history.',
            '**Search.** Use **Settings → Advanced → Reset Ranking** to clear learned ranking data. Use **Reset Suggestions** in Apps settings to clear app activity.',
            '**Models.** You can remove a downloaded model in Models settings when it’s no longer in use.',
          ],
        },
        {
          t: 'p',
          text: 'To erase a feature’s data, open **Settings → Features → Advanced** and choose **Erase Data** for that feature. This removes its data folder, caches and ranking entries. For encrypted histories and libraries, it also removes the associated Keychain key.',
        },
        {
          t: 'p',
          text: 'When you erase Meetings or Dictation data, copies you edited or commented on in Notes can remain. Select **Also delete kept copies** to remove those too.',
        },
        {
          t: 'p',
          text: 'Remember to delete any exports you saved elsewhere. To delete information a provider has received, use that provider’s privacy controls or contact it directly.',
        },
        {
          t: 'p',
          text: 'For help with a deletion request, write to contact@lintelapp.com. Please don’t include a recording, transcript or private note.',
        },
        {
          t: 'h3',
          text: 'Your rights (GDPR)',
        },
        {
          t: 'ul',
          items: [
            'Your recordings, transcripts, notes and dictations are on your Mac. The data controller has no access to them.',
            'The controller is responsible for the website’s connection data and for messages you send. The legal basis is legitimate interest (Article 6(1)(f) GDPR): running and securing the website, and answering your message.',
            'Cloudflare forwards messages sent to contact@lintelapp.com, and our email provider stores them. We keep them for as long as it takes to deal with the matter.',
            'Cloudflare may process connection data in the United States. It takes part in the EU-U.S. Data Privacy Framework.',
            'You have the right to access, correct and delete your data, and to restrict its processing. Write to contact@lintelapp.com.',
            '**You can also object to the processing at any time**, on grounds relating to your situation.',
            'You can complain to the Polish data protection authority (UODO) or to the authority in your country.',
          ],
        },
        {
          t: 'h3',
          text: 'Report a security issue',
        },
        {
          t: 'p',
          text: 'Use the private reporting channel listed in [security.txt](https://lintelapp.com/.well-known/security.txt). Please leave personal information and real meeting content out of your report.',
        },
        {
          t: 'h3',
          text: 'Changes to this policy',
        },
        {
          t: 'p',
          text: 'When our data practices change, we will update this page and its revision date. If a change requires your consent, we will ask for it first.',
        },
      ],
    },
    {
      heading: 'Frequently asked questions',
      blocks: [
        {
          t: 'h3',
          text: 'Can I keep speech recognition and meeting notes local?',
        },
        {
          t: 'p',
          text: 'Yes. Use the built-in speech models and choose **Local** for meeting notes. Download the models you need first.',
        },
        {
          t: 'h3',
          text: 'Does choosing a local model stop update checks?',
        },
        {
          t: 'p',
          text: 'No. Automatic update checks have their own setting in **Settings → General → Updates**.',
        },
        {
          t: 'h3',
          text: 'What about diagnostics and crash reports?',
        },
        {
          t: 'p',
          text: 'Lintel keeps local recording diagnostics. **Copy diagnostics** in Meetings and Window Management settings copies a report to your clipboard. Check the report before you share it.',
        },
        {
          t: 'p',
          text: 'For questions about diagnostics and crash reports, write to contact@lintelapp.com.',
        },
      ],
    },
  ],
} satisfies PrivacyCopy;
