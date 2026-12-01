// The Unify face: deep blue tile, two sleepy cream eyes looking up, a tiny orange mouth.
// One SVG source for everything: the app (welcome screen, title bar, taskbar, tray),
// the installer icon (scripts/make-icon.js) and the intro video.
// `p` prefixes the SVG ids so several copies can live on one page.
function logoSVG(p = 'u') {
  const eyeL = 'M31 97Q31 91 37 90.8L110 88.7Q116 88.5 116 94.5L116 125.5Q116 151.5 90 151.5L57 151.5Q31 151.5 31 125.5Z';
  const eyeR = 'M140 93.2Q140 87.2 146 87L220 84.7Q226 84.5 226 90.5L226 122Q226 148 200 148L166 148Q140 148 140 122Z';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">
  <defs>
    <clipPath id="${p}-tile"><rect width="256" height="256" rx="57.6"/></clipPath>
    <clipPath id="${p}-l"><path d="${eyeL}"/></clipPath>
    <clipPath id="${p}-r"><path d="${eyeR}"/></clipPath>
    <filter id="${p}-grain" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" stitchTiles="stitch"/>
      <feColorMatrix type="saturate" values="0"/>
    </filter>
  </defs>
  <g clip-path="url(#${p}-tile)">
    <rect width="256" height="256" fill="#0d4a9c"/>
    <g class="eye">
      <path d="${eyeL}" fill="#f2e6cc"/>
      <g clip-path="url(#${p}-l)"><ellipse class="pupil" cx="72" cy="89.5" rx="16" ry="22" fill="#121212"/></g>
    </g>
    <g class="eye">
      <path d="${eyeR}" fill="#f2e6cc"/>
      <g clip-path="url(#${p}-r)"><ellipse class="pupil" cx="186" cy="85.8" rx="16.8" ry="22" fill="#121212"/></g>
    </g>
    <path d="M123 173L142 166.5" stroke="#f0692a" stroke-width="7" stroke-linecap="round"/>
    <rect width="256" height="256" filter="url(#${p}-grain)" opacity=".09" style="mix-blend-mode:overlay"/>
  </g>
</svg>`;
}

if (typeof module !== 'undefined') module.exports = { logoSVG };
