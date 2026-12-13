// Concept C · Notch: a small robot companion. The app ring is its antenna, the pill's level bars its voice meter.
import { createMascot } from '../core.js';

export const markup = `<svg class="mx mx-notch" data-state="idle" viewBox="0 0 128 128" width="128" height="128" aria-hidden="true" focusable="false">
<ellipse class="n-sh f-ink" cx="64" cy="123" rx="24" ry="3.5" fill-opacity=".16"/>
<g class="rig"><g class="lean">
<ellipse class="n-jet f-acc" cx="64" cy="118" rx="10" ry="2.5" fill-opacity=".7"/>
<rect class="f-qt" x="57" y="82" width="14" height="10" rx="2"/>
<g class="torso"><rect class="f-cream s-line" stroke-width="3.5" x="40" y="88" width="48" height="25" rx="11"/><circle class="f-coal" cx="64" cy="100.5" r="4.5"/><g class="n-led"><circle class="f-deep" cx="64" cy="100.5" r="4.5"/><circle class="f-teal" cx="64" cy="100.5" r="2"/></g><circle class="n-led-x f-crim" cx="64" cy="100.5" r="4.5"/></g>
<g class="hp"><g class="head">
<rect class="f-cream s-line" stroke-width="2.5" x="61.5" y="17" width="5" height="15" rx="2.5"/>
<g class="n-ant" transform="rotate(-105 64 11)"><circle class="n-rg s-acc" cx="64" cy="11" r="8" stroke-width="3.5" pathLength="100" stroke-dasharray="83.3 16.7"/><circle class="n-arc s-ink" cx="64" cy="11" r="8" stroke-width="3.5" pathLength="100" stroke-dasharray="30 70"/></g>
<g class="n-erg" transform="rotate(-75 64 11)"><circle class="s-err" cx="64" cy="11" r="8" stroke-width="3.5" pathLength="100" stroke-dasharray="66.7 33.3"/></g>
<circle class="n-dot f-acc" cx="64" cy="11" r="3"/>
<circle class="f-cream s-line" stroke-width="3" cx="24" cy="58" r="7.5"/><circle class="f-cream s-line" stroke-width="3" cx="104" cy="58" r="7.5"/>
<g class="n-ear"><circle class="f-deep" cx="24" cy="58" r="3.5"/><circle class="f-deep" cx="104" cy="58" r="3.5"/></g>
<rect class="f-cream s-line" stroke-width="3.5" x="24" y="30" width="80" height="56" rx="20"/>
<rect class="f-coal" x="33" y="39" width="62" height="38" rx="13"/>
<path class="f-cream" fill-opacity=".16" d="M38 52q0-9 9-9h9q3 0 1 2.5-11 1.5-16 8.5-3 2-3-2z"/>
<g class="face"><g class="gaze">
<g class="eye el"><rect class="e-open f-teal" x="44.5" y="46" width="11" height="16" rx="5.5"/><path class="e-happy s-teal" d="M43 57q7-9 14 0"/><path class="e-shut s-teal" d="M44 55h12"/><path class="e-x s-red" d="M46 50l8 8m0-8l-8 8"/></g>
<g class="eye er"><rect class="e-open f-teal" x="72.5" y="46" width="11" height="16" rx="5.5"/><path class="e-happy s-teal" d="M71 57q7-9 14 0"/><path class="e-shut s-teal" d="M72 55h12"/><path class="e-x s-red" d="M74 50l8 8m0-8l-8 8"/></g>
<path class="n-smile s-teal" d="M58 67q6 5 12 0"/><path class="n-wob s-red" d="M54 69q2.5-3 5 0t5 0 5 0 5 0"/>
<g class="n-bars"><rect class="f-teal" x="53" y="64" width="3.5" height="10" rx="1.75"/><rect class="f-teal" x="57.5" y="64" width="3.5" height="10" rx="1.75"/><rect class="f-teal" x="62" y="64" width="3.5" height="10" rx="1.75"/><rect class="f-teal" x="66.5" y="64" width="3.5" height="10" rx="1.75"/><rect class="f-teal" x="71" y="64" width="3.5" height="10" rx="1.75"/></g>
</g></g>
</g></g>
<g class="n-cd"><rect class="f-card s-ink" stroke-width="2.5" x="42" y="92" width="44" height="28" rx="4"/><path class="s-qt" stroke-width="2.5" d="M49 101h22M49 108h14"/><circle class="f-acc" cx="77" cy="111" r="3.5"/></g>
<g class="arm al"><rect class="f-cream s-line" stroke-width="3" x="29" y="90" width="10" height="23" rx="5"/></g>
<g class="arm ar"><rect class="f-cream s-line" stroke-width="3" x="89" y="90" width="10" height="23" rx="5"/></g>
</g></g>
<g class="sp"><path class="f-acc" d="M14 24l2.2 5.8 5.8 2.2-5.8 2.2-2.2 5.8-2.2-5.8-5.8-2.2 5.8-2.2z"/><path class="f-acc" d="M114 20.5l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z"/><path class="f-acc" d="M10 88.5l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z"/></g>
<g class="zz"><path class="s-qt" stroke-width="3" d="M96 18h7l-7 8h7"/><path class="s-qt" stroke-width="3.5" d="M108 0h9l-9 11h9"/></g>
</svg>`;

/** mount(el, { state, size, follow, poke, sleepAfter }) -> { setState, setLevel, lookAt, poke, pause, resume, destroy } */
export const mount = (el, opts) => createMascot(el, markup, opts);
