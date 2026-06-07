export const SLOTS_CASUAL = [
  { id: 'qb',    label: 'QB',   fullLabel: 'Quarterback',     posClass: 'pos-qb',   accepts: ['QB']         },
  { id: 'rb1',   label: 'RB',   fullLabel: 'Running Back',    posClass: 'pos-rb',   accepts: ['RB']         },
  { id: 'wr1',   label: 'WR',   fullLabel: 'Wide Receiver 1', posClass: 'pos-wr',   accepts: ['WR']         },
  { id: 'wr2',   label: 'WR',   fullLabel: 'Wide Receiver 2', posClass: 'pos-wr',   accepts: ['WR']         },
  { id: 'te',    label: 'TE',   fullLabel: 'Tight End',       posClass: 'pos-te',   accepts: ['TE']         },
  { id: 'edge1', label: 'EDGE', fullLabel: 'Edge Rusher',       posClass: 'pos-edge', accepts: ['DL'] },
  { id: 'dl1',   label: 'DT',   fullLabel: 'Defensive Tackle', posClass: 'pos-dl',   accepts: ['DL'] },
  { id: 'lb1',   label: 'LB',   fullLabel: 'Linebacker',      posClass: 'pos-lb',   accepts: ['LB']         },
  { id: 'cb1',   label: 'CB',   fullLabel: 'Cornerback 1',    posClass: 'pos-cb',   accepts: ['CB']         },
  { id: 'cb2',   label: 'CB',   fullLabel: 'Cornerback 2',    posClass: 'pos-cb',   accepts: ['CB']         },
  { id: 's',     label: 'S',    fullLabel: 'Safety',          posClass: 'pos-s',    accepts: ['S']          },
  { id: 'k',     label: 'K',    fullLabel: 'Kicker',          posClass: 'pos-k',    accepts: ['K']          },
];

export const SLOTS_PRO = [
  { id: 'qb',    label: 'QB',   fullLabel: 'Quarterback',        posClass: 'pos-qb',   accepts: ['QB']         },
  { id: 'rb1',   label: 'RB',   fullLabel: 'Running Back 1',     posClass: 'pos-rb',   accepts: ['RB']         },
  { id: 'rb2',   label: 'RB',   fullLabel: 'Running Back 2',     posClass: 'pos-rb',   accepts: ['RB']         },
  { id: 'wr1',   label: 'WR',   fullLabel: 'Wide Receiver 1',    posClass: 'pos-wr',   accepts: ['WR']         },
  { id: 'wr2',   label: 'WR',   fullLabel: 'Wide Receiver 2',    posClass: 'pos-wr',   accepts: ['WR']         },
  { id: 'wr3',   label: 'WR',   fullLabel: 'Wide Receiver 3',    posClass: 'pos-wr',   accepts: ['WR']         },
  { id: 'te',    label: 'TE',   fullLabel: 'Tight End',          posClass: 'pos-te',   accepts: ['TE']         },
  { id: 'ol1',   label: 'OL',   fullLabel: 'Left Tackle',        posClass: 'pos-ol',   accepts: ['OL']         },
  { id: 'ol2',   label: 'OL',   fullLabel: 'Left Guard',         posClass: 'pos-ol',   accepts: ['OL']         },
  { id: 'ol3',   label: 'OL',   fullLabel: 'Center',             posClass: 'pos-ol',   accepts: ['OL']         },
  { id: 'ol4',   label: 'OL',   fullLabel: 'Right Guard',        posClass: 'pos-ol',   accepts: ['OL']         },
  { id: 'ol5',   label: 'OL',   fullLabel: 'Right Tackle',       posClass: 'pos-ol',   accepts: ['OL']         },
  { id: 'edge1', label: 'EDGE', fullLabel: 'Edge Rusher 1',      posClass: 'pos-edge', accepts: ['DL'] },
  { id: 'edge2', label: 'EDGE', fullLabel: 'Edge Rusher 2',      posClass: 'pos-edge', accepts: ['DL'] },
  { id: 'dl1',   label: 'DT',   fullLabel: 'Defensive Tackle 1', posClass: 'pos-dl',   accepts: ['DL'] },
  { id: 'dl2',   label: 'DT',   fullLabel: 'Defensive Tackle 2', posClass: 'pos-dl',   accepts: ['DL'] },
  { id: 'lb1',   label: 'LB',   fullLabel: 'Linebacker 1',       posClass: 'pos-lb',   accepts: ['LB']         },
  { id: 'lb2',   label: 'LB',   fullLabel: 'Linebacker 2',       posClass: 'pos-lb',   accepts: ['LB']         },
  { id: 'lb3',   label: 'LB',   fullLabel: 'Linebacker 3',       posClass: 'pos-lb',   accepts: ['LB']         },
  { id: 'cb1',   label: 'CB',   fullLabel: 'Cornerback 1',       posClass: 'pos-cb',   accepts: ['CB']         },
  { id: 'cb2',   label: 'CB',   fullLabel: 'Cornerback 2',       posClass: 'pos-cb',   accepts: ['CB']         },
  { id: 'fs',    label: 'FS',   fullLabel: 'Free Safety',        posClass: 'pos-s',    accepts: ['S']          },
  { id: 'ss',    label: 'SS',   fullLabel: 'Strong Safety',      posClass: 'pos-s',    accepts: ['S']          },
  { id: 'k',     label: 'K',    fullLabel: 'Kicker',             posClass: 'pos-k',    accepts: ['K']          },
];


export function getSlotsForMode(mode) {
  return mode === 'pro' ? SLOTS_PRO : SLOTS_CASUAL;
}
