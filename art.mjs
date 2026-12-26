export const art=`<svg class="doodle left" viewBox="0 0 260 270" aria-hidden="true">
<g stroke="#221e31" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
<ellipse cx="126" cy="246" rx="64" ry="6" fill="#d8cef9" stroke="none"/>
<g class="float">
<path fill="none" stroke-width="8" d="M92 177Q100 214 75 225 M141 183Q139 221 165 223"/>
<path fill="#fff" d="M86 214q-9 1-14-3c-18-7-39 9-30 18l38 8q9-5 6-23ZM153 214q14 1 20-6 20-9 24 8l-32 18q-10-3-12-20Z"/>
<g transform="rotate(-13 120 130)">
<rect x="56" y="56" width="131" height="139" rx="18" fill="#7045ef"/>
<rect x="50" y="50" width="130" height="136" rx="18" fill="#bdacff"/>
<path d="M52 84H179M73 38v24m22-24v24m22-24v24m22-24v24m22-24v24" stroke-width="6"/>
<g class="blink" fill="#211e31"><ellipse cx="118" cy="114" rx="4" ry="10"/><ellipse cx="145" cy="114" rx="4" ry="10"/></g>
<path d="M115 138q13 24 30 0" fill="none"/>
<path d="M93 130h10m51 0h10" stroke="#ef8378" stroke-width="7"/>
<path d="M58 116Q3 135 31 175m146-51q29 20 44-9" fill="none" stroke-width="7"/>
<path d="M26 169q12-10 18 1c13 5 6 22-8 23q-18-1-10-24" fill="white"/>
</g>
<g class="wave"><path fill="#ffbd4a" d="M196 148l-12-77 4-26 15 23 12 77Z"/><path fill="#fff5d7" d="M184 71l4-26 15 23Z"/><path fill="white" d="M190 131q-11-2-9-12 3-7 12-4 9-13 19-6 17 2 10 18-7 12-32 4Z"/></g>
</g><path d="M20 77 6 72m22-9L18 46m178-22 9-13" fill="none"/></g></svg>
<svg class="doodle right" viewBox="0 0 270 270" aria-hidden="true">
<ellipse cx="134" cy="247" rx="63" ry="6" fill="#d8cef9"/>
<g stroke="#221e31" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><g class="float">
<path d="M109 168q20 30-26 54m77-48q41 46 56 3" fill="none" stroke-width="8"/>
<path fill="white" d="M92 215q1-10-19-10-33-1-22 17l39 10q8-6 2-17Zm113-34q-13-17 1-27 11-6 23 23l-4 15q-15 4-20-11Z"/>
<path d="M79 127Q36 144 29 98m144 10q37-7 53 31" fill="none" stroke-width="7"/>
<path fill="white" d="M215 130q8-12 21-4 15 12-1 22-11 7-15-3-9-3-5-15Z"/>
<g transform="rotate(12 130 114)">
<path fill="#ffc658" d="M132 28q9-13 17 2l19 39 46 3q15 2 6 17l-31 33 11 44q3 16-14 13l-42-19-38 26q-16 8-17-10l2-44-36-28q-12-14 4-18l44-12Z"/>
<g class="blink"><ellipse cx="111" cy="103" rx="3.5" ry="9"/><ellipse cx="140" cy="103" rx="3.5" ry="9"/></g>
<path d="M113 125q14 21 28-2" fill="none"/><path d="M92 120h8m54-3h8" stroke="#f58a62" stroke-width="7"/></g>
<g class="wave"><path fill="#fff" d="M23 106Q6 96 14 77Q20 70 24 82L20 62Q20 54 27 58L34 75L41 58Q49 53 49 64L44 80Q57 80 48 98Q43 109 23 106Z"/></g>
</g><path fill="#ab98ff" d="M222 20q0 23 22 23-22 0-22 23 0-23-22-23 22 0 22-23Z"/><path d="M55 34 65 47M76 26l3 14"/></g></svg>`
const paths={
 overview:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 tasks:'M3 6l2 2 4-5M12 6h9M3 13l2 2 4-5M12 13h9M3 20l2 2 4-5M12 20h9',
 team:'M16 21v-2a7 6 0 0 0-14 0v2M9 3a4 4 0 1 0 .01 8A4 4 0 0 0 9 3M16 4q7 3 0 7M18 14q5 1 4 7',
 graph:'M3 3h7v6H3zM14 15h7v6h-7zM6 9v6q0 3 3 3h5M14 3h7v6h-7z',
 sim:'M3 6h6m4 0h8M3 18h12m4 0h2M9 3h4v6H9zM15 15h4v6h-4z',
 note:'M4 2h12l4 4v16H4zM8 10h8M8 14h8M8 18h5',
 plus:'M12 5v14M5 12h14',arrow:'M3 12h17M14 5l7 7-7 7',menu:'M3 6h18M3 12h18M3 18h18',
 spark:'M10 4Q10 13 2 13Q10 13 10 22Q10 13 18 13Q10 13 10 4M19 2v6M16 5h6',
 close:'M5 5l14 14M19 5L5 19',check:'M4 12l5 5L20 6',gear:'M4 4h16v16H4zM9 12h6M12 9v6',
 clock:'M12 2a10 10 0 1 0 .01 20A10 10 0 0 0 12 2M12 6v6l4 2',
 board:'M3 4h18v16H3zM9 4v16M15 4v16',down:'M6 9l6 6 6-6',back:'M20 12H4m6 6-6-6 6-6',
 folder:'M2 5h8l2 3h10v12H2z',edit:'M4 16L17 3l4 4-13 13-5 1zM14 6l4 4',
 trash:'M3 6h18M9 3h6M5 6l1 15h12l1-15M10 10v7M14 10v7',
}
export const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>'