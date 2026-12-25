import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import './CraftHouse.css';

// Put a photo for each room in public/rooms/ using these file names.
const FILES = ['video', 'thumbnail', 'graphic', 'motion', 'social', 'camera', 'script', 'web'];

export default function CraftHouse({ rooms, onPick }) {
  const [open, setOpen] = useState(false);
  const [room, setRoom] = useState(0);
  const [missing, setMissing] = useState({});
  const calm = useReducedMotion();
  const [name, line] = rooms[room];

  return (
    <div className="crafthouse">
      <div className="ch-stage">
        <AnimatePresence initial={false}>
          <motion.div
            key={room}
            className="ch-room"
            initial={{ opacity: 0, scale: calm ? 1 : 1.25 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: calm ? 1 : 0.85 }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          >
            {!missing[room] && (
              <img
                src={`/rooms/${FILES[room]}.jpg`}
                alt=""
                onError={() => setMissing((m) => ({ ...m, [room]: true }))}
              />
            )}
          </motion.div>
        </AnimatePresence>

        {open && (
          <div className="ch-info">
            <h3>{name}</h3>
            <p>{line}</p>
            <button type="button" onClick={() => onPick(room)}>See talent</button>
          </div>
        )}

        {['left', 'right'].map((side) => (
          <motion.div
            key={side}
            className={`ch-door ch-${side}`}
            aria-hidden="true"
            initial={false}
            animate={
              calm
                ? { opacity: open ? 0 : 1 }
                : { rotateY: open ? (side === 'left' ? -105 : 105) : 0 }
            }
            transition={{ duration: 1.4, ease: [0.65, 0, 0.35, 1] }}
          />
        ))}

        {!open && (
          <button type="button" className="ch-enter" onClick={() => setOpen(true)}>
            Open the door
          </button>
        )}
      </div>

      {open && (
        <div className="ch-nav">
          {rooms.map(([label], i) => (
            <button type="button" key={label} aria-pressed={i === room} onClick={() => setRoom(i)}>
              {label}
            </button>
          ))}
          <button type="button" onClick={() => setOpen(false)}>Close the door</button>
        </div>
      )}
    </div>
  );
}