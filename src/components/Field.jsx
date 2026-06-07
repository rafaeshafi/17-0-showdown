import styles from './Field.module.css';

const POS_COLOR = {
  QB: '#1d4ed8', RB: '#15803d', WR: '#7e22ce',
  OL: '#c2410c', EDGE: '#7c2d12', DL: '#991b1b',
  LB: '#92400e', CB: '#3730a3', S: '#9d174d', K: '#374151',
};

const FORMATION = {
  // Offense: top = own endzone (furthest from LOS), bottom = at LOS
  // Defense: top = at LOS, bottom = deep secondary
  casual: [
    ['rb1'],                 // RB — deepest in backfield
    ['qb'],                  // QB — in shotgun behind center
    ['wr1', 'te', 'wr2'],   // WRs + TE — at the line of scrimmage
    null,                    // Line of scrimmage
    ['edge1', 'dl1'],        // D-line — at LOS
    ['lb1'],                 // Linebacker — second level
    ['cb1', 's', 'cb2'],    // Secondary — deep
    ['k'],
  ],
  pro: [
    ['rb1', 'rb2'],                                                    // RBs — deepest
    ['qb'],                                                             // QB — behind center
    ['wr1', 'wr3', 'ol1', 'ol2', 'ol3', 'ol4', 'ol5', 'te', 'wr2'], // Full LOS
    null,
    ['edge1', 'dl1', 'dl2', 'edge2'],    // D-line at LOS
    ['lb1', 'lb2', 'lb3'],               // Linebackers — second level
    ['cb1', 'fs', 'ss', 'cb2'],          // Secondary — deep
    ['k'],
  ],
};

export default function Field({ roster, slots, mode, eligibleSlots = [], onSlotClick }) {
  const slotMap = Object.fromEntries(slots.map(s => [s.id, s]));
  const rows = FORMATION[mode] || FORMATION.casual;

  return (
    <div className={styles.field}>
      {rows.map((row, rowIdx) => {
        if (row === null) {
          return <div key={`los-${rowIdx}`} className={styles.los} />;
        }
        return (
          <div key={rowIdx} className={styles.row}>
            {row.map(slotId => {
              const slot = slotMap[slotId];
              if (!slot) return null;
              const player = roster[slotId];
              const isEligible = eligibleSlots.includes(slotId);
              const color = player ? (POS_COLOR[player.positions[0]] || '#4b5563') : null;

              let cls = styles.bubble;
              if (isEligible) cls += ' ' + styles.bubbleEligible;
              else if (color) cls += ' ' + styles.bubbleFilled;

              return (
                <button
                  key={slotId}
                  className={cls}
                  style={color && !isEligible ? { '--slot-color': color } : {}}
                  onClick={() => onSlotClick && onSlotClick(slotId)}
                  title={player ? player.name : slot.fullLabel}
                >
                  {player ? (
                    <span className={styles.filledLabel}>
                      {player.name.split(' ').pop()}
                    </span>
                  ) : (
                    <span className={styles.emptyLabel}>{slot.label}</span>
                  )}
                </button>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
