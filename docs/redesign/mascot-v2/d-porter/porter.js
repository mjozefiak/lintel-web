// Concept D · Porter: a living doorway. The lintel beam is its brow, the doorway its face, the door its mood.
import { createMascot } from '../core.js';

export const markup = `<svg class="mx mx-porter" data-state="idle" viewBox="0 0 128 128" width="128" height="128" aria-hidden="true" focusable="false">
<ellipse class="f-ink" cx="64" cy="120" rx="46" ry="4" fill-opacity=".14"/>
<path class="p-lt f-acc" fill-opacity=".25" d="M41 113h46l22 10H19z"/>
<g class="p-wv"><path class="s-acc" stroke-width="4" d="M108 60q6 12 0 24"/><path class="s-acc" stroke-width="4" d="M117 52q9 20 0 40"/></g>
<g class="rig"><g class="lean">
<ellipse class="f-ink" cx="35" cy="112" rx="9" ry="5"/><ellipse class="f-ink" cx="93" cy="112" rx="9" ry="5"/>
<path class="f-ink" d="M29 36h12v76H29zM87 36h12v76H87z"/>
<rect class="f-coal s-pg" stroke-width="3" x="41" y="36" width="46" height="76"/>
<g class="face"><g class="gaze">
<g class="eye el"><ellipse class="e-open f-cream" cx="57" cy="64" rx="5" ry="7"/><path class="e-happy s-cream" d="M52.5 67q4.5-7 9 0"/><path class="e-shut s-cream" d="M51 64q6 5 12 0"/><circle class="e-dot f-cream" cx="57" cy="65" r="3"/></g>
<g class="eye er"><ellipse class="e-open f-cream" cx="71" cy="64" rx="5" ry="7"/><path class="e-happy s-cream" d="M66.5 67q4.5-7 9 0"/><path class="e-shut s-cream" d="M65 64q6 5 12 0"/><circle class="e-dot f-cream" cx="71" cy="65" r="3"/></g>
<path class="p-sm s-cream" d="M60 80q4 3.5 8 0"/>
</g></g>
<g class="p-cs"><g class="p-c"><rect class="f-card s-ink" stroke-width="2" x="56" y="88" width="16" height="12" rx="2"/><path class="s-qt" stroke-width="2" d="M59.5 93h9"/></g><g class="p-c"><rect class="f-card s-ink" stroke-width="2" x="56" y="88" width="16" height="12" rx="2"/><path class="s-qt" stroke-width="2" d="M59.5 93h9"/></g></g>
<g class="door"><rect class="f-acc" x="41" y="36" width="46" height="76"/><path class="s-on" stroke-width="2.5" stroke-opacity=".35" d="M47 44h34v28H47zM47 79h34v27H47z"/><circle class="f-on" cx="80" cy="76" r="3"/></g>
<g class="beam"><rect class="f-ink" x="18" y="23" width="92" height="14" rx="3"/><rect class="p-live f-acc" x="18" y="23" width="92" height="14" rx="3"/><rect class="p-scan f-acc" x="22" y="27" width="16" height="6" rx="3"/></g>
</g></g>
<g class="p-du"><circle class="f-qt" cx="18" cy="110" r="4"/><circle class="f-qt" cx="110" cy="108" r="3"/></g>
<g class="p-ok"><circle class="f-ink" cx="112" cy="12" r="10"/><path class="s-pg" stroke-width="3" d="M107.5 12l3 3 6-6"/></g>
<g class="sp"><path class="f-acc" d="M10 40l2.2 5.8 5.8 2.2-5.8 2.2-2.2 5.8-2.2-5.8-5.8-2.2 5.8-2.2z"/><path class="f-acc" d="M118 40.5l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z"/><path class="f-acc" d="M12 84.5l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z"/></g>
<g class="zz"><path class="s-qt" stroke-width="3" d="M90 10h7l-7 8h7"/><path class="s-qt" stroke-width="3.5" d="M104 1h9l-9 11h9"/></g>
</svg>`;

/** mount(el, { state, size, follow, poke, sleepAfter }) -> { setState, setLevel, lookAt, poke, pause, resume, destroy } */
export const mount = (el, opts) => createMascot(el, markup, opts);
