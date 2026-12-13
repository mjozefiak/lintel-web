// Concept A · Hum: a living teal orb that listens. Eyes carry the character; the orb's light carries the voice.
import { createMascot } from '../core.js';

export const markup = `<svg class="mx mx-hum" data-state="idle" viewBox="0 0 128 128" width="128" height="128" aria-hidden="true" focusable="false">
<ellipse class="h-sh f-ink" cx="64" cy="121" rx="30" ry="4" fill-opacity=".14"/>
<g class="h-rip"><circle class="h-r1 s-acc" cx="64" cy="64" r="46" stroke-width="2.5"/><circle class="h-r2 s-acc" cx="64" cy="64" r="46" stroke-width="2"/></g>
<g class="h-ring" transform="rotate(-105 64 64)"><circle class="s-qt" cx="64" cy="64" r="56" stroke-width="3" stroke-opacity=".4" pathLength="100" stroke-dasharray="83.3 16.7"/><circle class="h-arc s-ink" cx="64" cy="64" r="56" stroke-width="4.5" pathLength="100" stroke-dasharray="30 70"/></g>
<g class="h-err" transform="rotate(-75 64 64)"><circle class="s-err" cx="64" cy="64" r="56" stroke-width="4.5" pathLength="100" stroke-dasharray="66.7 33.3"/></g>
<g class="rig"><g class="lean"><g class="amp"><g class="body">
<circle class="f-acc" cx="64" cy="64" r="44"/>
<g class="h-sw"><circle class="f-cream" cx="82" cy="50" r="20" fill-opacity=".13"/><circle class="f-cream" cx="48" cy="84" r="13" fill-opacity=".08"/></g>
<path class="f-cream" fill-opacity=".55" d="M32 54a34 34 0 0 1 21-23 4 4 0 0 1 3 7 27 27 0 0 0-16 18 4 4 0 0 1-8-2z"/>
</g></g>
<g class="face"><g class="gaze">
<g class="eye el"><rect class="e-open f-on" x="44" y="51" width="12" height="22" rx="6"/><path class="e-happy s-on" d="M43 65q7-9 14 0"/><path class="e-shut s-on" d="M43 63q7 6 14 0"/><circle class="e-dot f-on" cx="50" cy="64" r="4.5"/></g>
<g class="eye er"><rect class="e-open f-on" x="72" y="51" width="12" height="22" rx="6"/><path class="e-happy s-on" d="M71 65q7-9 14 0"/><path class="e-shut s-on" d="M71 63q7 6 14 0"/><circle class="e-dot f-on" cx="78" cy="64" r="4.5"/></g>
<path class="h-smile s-on" d="M58 81q6 5 12 0"/><path class="h-wob s-on" d="M53 84q2.75-3 5.5 0t5.5 0 5.5 0 5.5 0"/>
</g></g></g></g>
<g class="h-card"><rect class="f-card s-ink" x="94" y="64" width="28" height="21" rx="4" stroke-width="2.5"/><path class="s-qt" stroke-width="2.5" d="M100 71h16M100 78h10"/></g>
<g class="h-ok"><circle class="f-ink" cx="101" cy="98" r="12"/><path class="s-pg" stroke-width="3.5" d="M95.5 98l4 4 7.5-7.5"/></g>
<g class="sp"><path class="f-acc" d="M18 18l2.2 5.8 5.8 2.2-5.8 2.2-2.2 5.8-2.2-5.8-5.8-2.2 5.8-2.2z"/><path class="f-acc" d="M110 12.5l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z"/><path class="f-acc" d="M10 74.5l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z"/></g>
<g class="zz"><path class="s-qt" stroke-width="3" d="M100 30h7l-7 8h7"/><path class="s-qt" stroke-width="3.5" d="M110 8h9l-9 11h9"/></g>
</svg>`;

/** mount(el, { state, size, follow, poke, sleepAfter }) -> { setState, setLevel, lookAt, poke, pause, resume, destroy } */
export const mount = (el, opts) => createMascot(el, markup, opts);
