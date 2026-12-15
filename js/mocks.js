/* Illustrative mock-ups for family-health projects. All numbers and names here are FAKE. */
window.MOCKS = (function () {
  const F = 'font-family="JetBrains Mono, monospace"';
  const S = 'font-family="Space Grotesk, sans-serif"';
  const stamp = (w, h) => `<g><rect x="${w - 168}" y="${h - 34}" width="156" height="22" rx="11" fill="#f59e0b" opacity=".92"/>
    <text x="${w - 90}" y="${h - 19}" ${F} font-size="11" font-weight="600" text-anchor="middle" fill="#111">FAKE DATA · MOCK-UP</text></g>`;

  function line(vals, x0, y0, w, h, min, max, color) {
    const step = w / (vals.length - 1);
    const pts = vals.map((v, i) => `${(x0 + i * step).toFixed(1)},${(y0 + h - (v - min) / (max - min) * h).toFixed(1)}`);
    return `<polyline points="${pts.join(' ')}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round"/>` +
      pts.map(p => `<circle cx="${p.split(',')[0]}" cy="${p.split(',')[1]}" r="2.8" fill="${color}"/>`).join('');
  }

  function vitals() {
    const sys = [128, 132, 126, 135, 129, 124, 131, 127, 122, 125, 130, 126, 121, 124];
    const dia = [82, 85, 80, 88, 84, 79, 83, 81, 78, 80, 84, 80, 77, 79];
    const pul = [72, 75, 70, 78, 74, 71, 73, 69, 70, 72, 76, 71, 68, 70];
    const W = 720, H = 450;
    let grid = '';
    for (let i = 0; i <= 4; i++) grid += `<line x1="60" x2="690" y1="${120 + i * 55}" y2="${120 + i * 55}" stroke="#e5e7eb"/>` +
      `<text x="50" y="${124 + i * 55}" ${F} font-size="10" fill="#9ca3af" text-anchor="end">${140 - i * 20}</text>`;
    return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg"><rect width="${W}" height="${H}" rx="10" fill="#f8fafc"/>
      <rect width="${W}" height="46" rx="10" fill="#1e293b"/><rect y="36" width="${W}" height="10" fill="#1e293b"/>
      <text x="20" y="29" ${S} font-size="16" font-weight="600" fill="#fff">Vitals log</text>
      <text x="${W - 20}" y="29" ${S} font-size="12" fill="#94a3b8" text-anchor="end">Person A ▾   Last 14 days</text>
      ${[['Systolic', '124', '#ef4444'], ['Diastolic', '79', '#3b82f6'], ['Pulse', '70', '#10b981'], ['SpO₂', '98%', '#8b5cf6']].map((c, i) =>
        `<g transform="translate(${20 + i * 172},60)"><rect width="160" height="44" rx="8" fill="#fff" stroke="#e2e8f0"/>
         <rect width="4" height="44" rx="2" fill="${c[2]}"/><text x="14" y="18" ${S} font-size="11" fill="#64748b">${c[0]}</text>
         <text x="14" y="36" ${S} font-size="17" font-weight="700" fill="#0f172a">${c[1]}</text></g>`).join('')}
      ${grid}
      ${line(sys, 70, 120, 610, 220, 60, 140, '#ef4444')}${line(dia, 70, 120, 610, 220, 60, 140, '#3b82f6')}${line(pul, 70, 120, 610, 220, 60, 140, '#10b981')}
      ${stamp(W, H)}</svg>`;
  }

  function meds() {
    const rows = [['Medicine A 10 mg', '₹ 182', 'Generic A1 10 mg', '₹ 46', '75%'],
      ['Medicine B 20 mg', '₹ 240', 'Generic B2 20 mg', '₹ 98', '59%'],
      ['Medicine C 90 mg', '₹ 615', 'Generic C1 90 mg', '₹ 289', '53%'],
      ['Medicine D 5 mg', '₹ 96', 'Generic D3 5 mg', '₹ 31', '68%'],
      ['Cream E 1%', '₹ 155', 'Generic E2 1%', '₹ 72', '54%']];
    const W = 720, H = 360;
    return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg"><rect width="${W}" height="${H}" rx="10" fill="#0b1220"/>
      <text x="20" y="34" ${F} font-size="13" fill="#34d399">$ python3 meds.py prescription.txt</text>
      <text x="20" y="56" ${F} font-size="12" fill="#64748b">checking 5 medicines · same salt + strength · in stock only</text>
      ${['Prescribed', 'MRP', 'Cheapest in-stock substitute', 'Price', 'Saved'].map((h, i) =>
        `<text x="${[20, 200, 270, 520, 610][i]}" y="92" ${F} font-size="11" font-weight="600" fill="#94a3b8">${h}</text>`).join('')}
      <line x1="20" x2="700" y1="100" y2="100" stroke="#1f2937"/>
      ${rows.map((r, j) => r.map((c, i) => `<text x="${[20, 200, 270, 520, 610][i]}" y="${126 + j * 30}" ${F} font-size="12" fill="${i === 4 ? '#34d399' : i === 2 ? '#e5e7eb' : '#cbd5e1'}">${c}</text>`).join('')).join('')}
      <text x="20" y="290" ${F} font-size="12" fill="#f5c26b">monthly total: ₹ 1288 → ₹ 536  (−58%)</text>
      ${stamp(W, H)}</svg>`;
  }

  function vitalsApp() {
    const W = 720, H = 450;
    const seg = (x, y, txt, size) => `<text x="${x}" y="${y}" font-family="DSEG7 Classic, JetBrains Mono, monospace" font-size="${size}" font-weight="700" fill="#1f2937">${txt}</text>`;
    return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg"><rect width="${W}" height="${H}" rx="10" fill="#e2e8f0"/>
      <g transform="translate(70,24)"><rect width="230" height="400" rx="28" fill="#0f172a"/><rect x="10" y="14" width="210" height="372" rx="20" fill="#111827"/>
        <rect x="24" y="40" width="182" height="140" rx="10" fill="#9ca3af"/><rect x="38" y="54" width="154" height="112" rx="6" fill="#c7d2b8"/>
        ${seg(60, 100, '124', 36)}${seg(80, 140, '79', 30)}${seg(150, 158, '70', 16)}
        <rect x="30" y="46" width="170" height="128" rx="8" fill="none" stroke="#34d399" stroke-width="2" stroke-dasharray="6 5"/>
        <text x="115" y="206" ${S} font-size="12" fill="#e5e7eb" text-anchor="middle">Read from display</text>
        ${[['SYS', '124'], ['DIA', '79'], ['PULSE', '70']].map((r, i) => `<g transform="translate(24,${220 + i * 36})"><rect width="182" height="30" rx="7" fill="#1f2937"/>
          <text x="10" y="20" ${F} font-size="11" fill="#9ca3af">${r[0]}</text><text x="170" y="20" ${S} font-size="14" font-weight="700" fill="#fff" text-anchor="end">${r[1]}</text></g>`).join('')}
        <rect x="24" y="334" width="182" height="34" rx="9" fill="#34d399"/><text x="115" y="356" ${S} font-size="13" font-weight="700" fill="#052e1b" text-anchor="middle">Confirm &amp; send</text></g>
      <g transform="translate(350,60)"><text ${S} font-size="20" font-weight="700" fill="#0f172a">Photo → numbers → graph</text>
        ${['1  Point the phone at the monitor', '2  App reads the 7-segment digits', '3  You check and correct them', '4  Collector stores and graphs it', '5  Shared photos are filed too'].map((t, i) =>
          `<text y="${44 + i * 30}" ${S} font-size="14" fill="#334155">${t}</text>`).join('')}
        <g transform="translate(0,200)"><rect width="300" height="110" rx="10" fill="#fff"/>${line([131, 127, 129, 124, 126, 122, 124], 14, 14, 272, 82, 110, 140, '#ef4444')}</g></g>
      ${stamp(W, H)}</svg>`;
  }

  function bedside() {
    const W = 720, H = 450;
    return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg"><rect width="${W}" height="${H}" rx="10" fill="#0b0f14"/>
      <rect x="16" y="16" width="440" height="300" rx="8" fill="#1f2937"/>
      <rect x="60" y="180" width="330" height="90" rx="10" fill="#374151"/><rect x="60" y="160" width="80" height="34" rx="10" fill="#4b5563"/>
      <rect x="250" y="110" width="150" height="140" fill="none" stroke="#f59e0b" stroke-width="2"/>
      <text x="254" y="104" ${F} font-size="11" fill="#f59e0b">person 0.94 · SITTING UP</text>
      <g stroke="#34d399" stroke-width="3" stroke-linecap="round"><line x1="320" y1="135" x2="322" y2="185"/><line x1="322" y1="185" x2="360" y2="215"/><line x1="360" y1="215" x2="372" y2="245"/>
        <line x1="322" y1="160" x2="295" y2="190"/><line x1="322" y1="160" x2="350" y2="185"/></g><circle cx="319" cy="125" r="11" fill="none" stroke="#34d399" stroke-width="3"/>
      <polygon points="40,290 200,290 210,310 30,310" fill="#ef4444" opacity=".18"/><text x="44" y="304" ${F} font-size="10" fill="#fca5a5">floor zone</text>
      <text x="24" y="36" ${F} font-size="11" fill="#9ca3af">CAM 1 · RTSP · 12 fps</text><circle cx="440" cy="32" r="5" fill="#ef4444"/>
      <g transform="translate(476,16)"><rect width="228" height="300" rx="8" fill="#111827"/><text x="14" y="26" ${S} font-size="14" font-weight="600" fill="#e5e7eb">Events</text>
        ${[['02:14', 'sitting up', '#f59e0b'], ['02:15', 'feet on floor', '#f97316'], ['02:16', 'left bed', '#ef4444'], ['02:21', 'back in bed', '#34d399'], ['05:40', 'sitting up', '#f59e0b']].map((e, i) =>
          `<g transform="translate(14,${46 + i * 44})"><rect width="200" height="36" rx="7" fill="#1f2937"/><rect width="4" height="36" rx="2" fill="${e[2]}"/>
           <text x="12" y="22" ${F} font-size="11" fill="#9ca3af">${e[0]}</text><text x="62" y="22" ${S} font-size="13" fill="#e5e7eb">${e[1]}</text></g>`).join('')}</g>
      <g transform="translate(16,332)"><rect width="688" height="60" rx="8" fill="#111827"/>
        <text x="14" y="25" ${F} font-size="11" fill="#9ca3af">MQTT → Home Assistant</text>
        <text x="14" y="46" ${F} font-size="12" fill="#34d399">bedside/state = "in_bed"   bedside/event = "left_bed"   snapshot.jpg</text></g>
      ${stamp(W, H)}</svg>`;
  }


  function pulse() {
    const W = 720, H = 450;
    // one fake night, 22:00 → 06:00, sampled every 10 min
    const hr = [74, 71, 69, 66, 64, 63, 62, 61, 60, 61, 59, 58, 58, 57, 58, 59, 60, 58, 57, 58, 60, 62, 61, 59, 58, 57, 58, 92, 97, 84, 72, 66, 63, 61, 60, 61, 62, 61, 63, 64, 66, 68, 70, 72, 74, 73, 75, 77];
    let grid = '';
    for (let i = 0; i <= 4; i++) grid += `<line x1="60" x2="470" y1="${110 + i * 60}" y2="${110 + i * 60}" stroke="#1f2a37"/>` +
      `<text x="52" y="${114 + i * 60}" ${F} font-size="10" fill="#64748b" text-anchor="end">${110 - i * 15}</text>`;
    const thrY = 110 + (110 - 90) / 60 * 240;
    const rooms = [['Bedroom', 'holding band', '#34d399'], ['Hall', 'standby', '#64748b'], ['Kitchen', 'standby', '#64748b'], ['Study', 'standby', '#64748b']];
    return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg"><rect width="${W}" height="${H}" rx="10" fill="#0b1220"/>
      <text x="20" y="34" ${S} font-size="16" font-weight="600" fill="#e5e7eb">Pulse · Person A</text>
      <text x="${W - 20}" y="34" ${S} font-size="12" fill="#94a3b8" text-anchor="end">last night  22:00 → 06:00</text>
      <text x="20" y="74" ${S} font-size="34" font-weight="700" fill="#f87171">77</text><text x="70" y="74" ${S} font-size="13" fill="#94a3b8">bpm now</text>
      <text x="170" y="74" ${S} font-size="13" fill="#e5e7eb">in <tspan font-weight="700" fill="#34d399">Bedroom</tspan></text>
      ${grid}
      <line x1="60" x2="470" y1="${thrY}" y2="${thrY}" stroke="#f59e0b" stroke-dasharray="5 4"/><text x="466" y="${thrY - 6}" ${F} font-size="10" fill="#f59e0b" text-anchor="end">alert 90</text>
      ${line(hr, 64, 110, 400, 240, 50, 110, '#f87171')}
      <g transform="translate(332,280)"><rect width="128" height="40" rx="6" fill="#422006" stroke="#f59e0b"/>
        <text x="10" y="17" ${F} font-size="10" fill="#fbbf24">03:50  alert sent</text><text x="10" y="31" ${F} font-size="10" fill="#fde68a">light blinked · ok</text></g>
      ${['22:00', '00:00', '02:00', '04:00', '06:00'].map((t, i) => `<text x="${64 + i * 100}" y="372" ${F} font-size="10" fill="#64748b" text-anchor="middle">${t}</text>`).join('')}
      <text x="505" y="110" ${S} font-size="13" font-weight="600" fill="#e5e7eb">Room nodes</text>
      ${rooms.map((r, i) => `<g transform="translate(505,${124 + i * 52})"><rect width="195" height="42" rx="8" fill="#111827" stroke="#1f2937"/>
        <circle cx="16" cy="21" r="5" fill="${r[2]}"/><text x="30" y="18" ${S} font-size="12" fill="#e5e7eb">${r[0]}</text>
        <text x="30" y="33" ${F} font-size="10" fill="#94a3b8">${r[1]}</text></g>`).join('')}
      ${stamp(W, H)}</svg>`;
  }

  return { vitals, meds, vitals_app: vitalsApp, bedside, pulse };
})();
