// Returns SVG markup for the ticket icon. scale = ticket size factor relative to 512 canvas.
function ticketSVG({ size = 512, scale = 1, rounded = false, bg = true }) {
  const W = 360,
    H = 216; // ticket body (unscaled)
  const notchR = 22,
    cornerR = 20; // side notches & scalloped corners
  const stubX = 250; // perforation x (from ticket left)
  const s = scale;
  // ticket path with scalloped corners and notches at perforation (top & bottom)
  const p = [
    `M ${cornerR} 0`,
    `L ${stubX - notchR} 0`,
    `A ${notchR} ${notchR} 0 0 0 ${stubX + notchR} 0`,
    `L ${W - cornerR} 0`,
    `A ${cornerR} ${cornerR} 0 0 0 ${W} ${cornerR}`,
    `L ${W} ${H - cornerR}`,
    `A ${cornerR} ${cornerR} 0 0 0 ${W - cornerR} ${H}`,
    `L ${stubX + notchR} ${H}`,
    `A ${notchR} ${notchR} 0 0 0 ${stubX - notchR} ${H}`,
    `L ${cornerR} ${H}`,
    `A ${cornerR} ${cornerR} 0 0 0 0 ${H - cornerR}`,
    `L 0 ${cornerR}`,
    `A ${cornerR} ${cornerR} 0 0 0 ${cornerR} 0 Z`,
  ].join(' ');
  return `
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">
  <defs>
    <radialGradient id="spot" cx="50%" cy="38%" r="70%">
      <stop offset="0" stop-color="#2E2924"/>
      <stop offset="1" stop-color="#1E1B18"/>
    </radialGradient>
    <filter id="shadow" x="-30%" y="-30%" width="160%" height="160%">
      <feDropShadow dx="0" dy="10" stdDeviation="12" flood-color="#000" flood-opacity="0.55"/>
    </filter>
  </defs>
  ${bg ? `<rect width="512" height="512" ${rounded ? 'rx="112"' : ''} fill="url(#spot)"/>` : ''}
  <g transform="translate(256 260) rotate(-12) scale(${s}) translate(${-W / 2} ${-H / 2})">
    <path d="${p}" fill="#EFE6D2" filter="url(#shadow)"/>
    <!-- inner frame on main part -->
    <rect x="20" y="20" width="${stubX - 40}" height="${H - 40}" rx="4" fill="none" stroke="#8E2F35" stroke-width="3"/>
    <!-- perforation -->
    <line x1="${stubX}" y1="${notchR + 8}" x2="${stubX}" y2="${H - notchR - 8}" stroke="#8E2F35" stroke-width="4" stroke-dasharray="2 9" stroke-linecap="round" opacity="0.75"/>
    <!-- ADMIT ONE -->
    <text x="${stubX / 2}" y="52" text-anchor="middle" font-family="'IBM Plex Mono'" font-weight="600" font-size="19" letter-spacing="5" fill="#8E2F35">ADMIT ONE</text>
    <!-- Main mark -->
    <text x="${stubX / 2}" y="160" text-anchor="middle" font-family="'Shippori Mincho B1'" font-weight="800" font-size="104" fill="#8E2F35">MP</text>
    <!-- stub: star stamp + number -->
    <circle cx="${(stubX + W) / 2}" cy="${H / 2 - 12}" r="30" fill="none" stroke="#8E2F35" stroke-width="3"/>
    <path transform="translate(${(stubX + W) / 2} ${H / 2 - 12}) scale(1.05)" d="M0,-18 L5.3,-7.3 17.1,-5.6 8.6,2.8 10.6,14.6 0,9 -10.6,14.6 -8.6,2.8 -17.1,-5.6 -5.3,-7.3 Z" fill="#8E2F35"/>
    <text x="${(stubX + W) / 2}" y="${H / 2 + 50}" text-anchor="middle" font-family="'IBM Plex Mono'" font-weight="600" font-size="15" letter-spacing="2" fill="#8E2F35">No.001</text>
  </g>
</svg>`;
}
module.exports = { ticketSVG };
