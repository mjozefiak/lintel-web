// Example mascot-v2 module: proves the slot contract (see NOTES.md). Not a design.
// The real module lives at docs/redesign/mascot-v2/index.js and is loaded by the prototype only when #mascot=a|b|c|d.
export function mount(slot, { variant, state }) {
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(`.mx{width:100%;height:100%;display:grid;place-items:center;border-radius:22%;background:var(--acc);color:var(--on-acc);font:700 12px/1.1 var(--mono);text-align:center;transform:translate(calc(var(--lx) * 4px),calc(var(--ly) * 4px));transition:transform .2s}`);
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
  const el = document.createElement('div');
  el.className = 'mx';
  const paint = (s) => { el.textContent = variant + '\n' + s; };
  paint(state);
  slot.appendChild(el);
  return {
    setState: paint,
    lookAt() {},          // the host already writes --lx/--ly on the slot; CSS above reads them
    poke() {},
    destroy() { el.remove(); document.adoptedStyleSheets = document.adoptedStyleSheets.filter((x) => x !== sheet); },
  };
}
