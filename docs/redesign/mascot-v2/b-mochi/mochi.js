// Concept B · Mochi: a soft, squashy blob with brows and a mouth. Squash and stretch carry the mood.
import { createMascot } from '../core.js';

export const markup = `<svg class="mx mx-mochi" data-state="idle" viewBox="0 0 128 128" width="128" height="128" aria-hidden="true" focusable="false">
<ellipse class="f-ink" cx="64" cy="119" rx="42" ry="4.5" fill-opacity=".14"/>
<g class="mo-wv"><path class="s-acc" stroke-width="4" d="M12 58q-6 12 0 24"/><path class="s-acc" stroke-width="4" d="M4 50q-9 20 0 40"/></g>
<g class="mo-th"><circle class="f-ink" cx="98" cy="24" r="3.5"/><circle class="f-ink" cx="108" cy="15" r="4.5"/><circle class="f-ink" cx="119" cy="6" r="5.5"/></g>
<g class="rig"><g class="lean"><g class="amp"><g class="body">
<path class="f-teal s-line" stroke-width="3.5" d="M18 100C14 66 34 26 64 26s50 40 46 74c-2 12-18 14-46 14s-44-2-46-14z"/>
<ellipse class="f-cream" fill-opacity=".6" cx="41" cy="47" rx="9" ry="5" transform="rotate(-38 41 47)"/>
<g class="mo-ck"><ellipse class="f-deep" fill-opacity=".45" cx="32" cy="84" rx="8" ry="5"/><ellipse class="f-deep" fill-opacity=".45" cx="96" cy="84" rx="8" ry="5"/></g>
</g></g>
<g class="face"><g class="gaze">
<g class="brow bl"><path class="s-line" d="M39 55q7-5 14-2"/></g><g class="brow br"><path class="s-line" d="M75 53q7-3 14 2"/></g>
<g class="eye el"><g class="e-open"><ellipse class="f-line" cx="46" cy="70" rx="6.5" ry="8.5"/><circle class="f-cream" cx="48.5" cy="66.5" r="2.4"/></g><path class="e-happy s-line" d="M39 72q7-9 14 0"/><path class="e-shut s-line" d="M39 70q7 6 14 0"/></g>
<g class="eye er"><g class="e-open"><ellipse class="f-line" cx="82" cy="70" rx="6.5" ry="8.5"/><circle class="f-cream" cx="84.5" cy="66.5" r="2.4"/></g><path class="e-happy s-line" d="M75 72q7-9 14 0"/><path class="e-shut s-line" d="M75 70q7 6 14 0"/></g>
<g class="mouth"><path class="m-smile s-line" d="M57 84q7 6 14 0"/><ellipse class="m-o f-line" cx="64" cy="88" rx="4.5" ry="5.5"/><path class="m-hmm s-line" d="M63 88q5-2.5 10 0"/><path class="m-grit s-line" d="M57 87q7-2 14 0"/><g class="m-grin"><path class="f-line" d="M52 82h24q0 14-12 14t-12-14z"/><path class="f-deep" d="M57 92.5q7-5 14 0q-7 3.5-14 0z"/></g><path class="m-wob s-line" d="M53 89q2.75-3 5.5 0t5.5 0 5.5 0 5.5 0"/></g>
<circle class="mo-bb f-cream s-line" fill-opacity=".55" stroke-width="2" cx="74" cy="92" r="5"/>
</g></g></g></g>
<g class="mo-dr"><path class="f-cream s-line" stroke-width="2.5" d="M104 30q7 9 0 14q-7-5 0-14z"/></g>
<g class="mo-cd"><rect class="f-card s-ink" stroke-width="2.5" x="48" y="0" width="32" height="22" rx="4"/><path class="s-qt" stroke-width="2.5" d="M54 8h20M54 14h12"/></g>
<g class="sp"><path class="f-acc" d="M16 20l2.2 5.8 5.8 2.2-5.8 2.2-2.2 5.8-2.2-5.8-5.8-2.2 5.8-2.2z"/><path class="f-acc" d="M112 18.5l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z"/><path class="f-acc" d="M8 70.5l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z"/></g>
<g class="zz"><path class="s-qt" stroke-width="3" d="M100 22h7l-7 8h7"/><path class="s-qt" stroke-width="3.5" d="M110 2h9l-9 11h9"/></g>
</svg>`;

/** mount(el, { state, size, follow, poke, sleepAfter }) -> { setState, setLevel, lookAt, poke, pause, resume, destroy } */
export const mount = (el, opts) => createMascot(el, markup, opts);
