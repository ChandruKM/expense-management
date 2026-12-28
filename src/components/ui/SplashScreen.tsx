"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

const HOLD = 1650; // ms before the screen starts to leave
const LEAVE = 550;
const COINS = [
  { x: 60, delay: 0.15 },
  { x: 92, delay: 0.5 },
  { x: 74, delay: 0.85 },
];

/** Coins drop into the wallet, then the whole screen shrinks into the balance card. */
export function SplashScreen({ onDone }: { onDone: () => void }) {
  const still = useReducedMotion();
  const [target, setTarget] = useState<string | null>(null);

  useEffect(() => {
    const leave = setTimeout(() => {
      const card = document.getElementById("balance-card")?.getBoundingClientRect();
      setTarget(
        card
          ? `inset(${card.top}px ${window.innerWidth - card.right}px ${
              window.innerHeight - card.bottom
            }px ${card.left}px round 24px)`
          : "inset(0px 0px 100% 0px round 0px)"
      );
    }, HOLD);
    const done = setTimeout(onDone, HOLD + LEAVE);
    return () => {
      clearTimeout(leave);
      clearTimeout(done);
    };
  }, [onDone]);

  const leaving = target !== null;

  return (
    <motion.div
      initial={{ clipPath: "inset(0px 0px 0px 0px round 0px)", opacity: 1 }}
      animate={
        leaving ? (still ? { opacity: 0 } : { clipPath: target, opacity: [1, 1, 0] }) : undefined
      }
      transition={{
        clipPath: { duration: 0.42, ease: [0.65, 0, 0.2, 1] },
        opacity: { duration: LEAVE / 1000, times: still ? undefined : [0, 0.76, 1] },
      }}
      className="fixed inset-0 z-50 bg-hero hero-glow text-white"
    >
      <motion.div
        animate={{ opacity: leaving ? 0 : 1 }}
        transition={{ duration: 0.15 }}
        className="h-full flex flex-col items-center justify-center gap-7 px-6"
      >
        <svg viewBox="0 0 160 170" className="w-40 overflow-visible" aria-hidden="true">
          {/* back of the wallet */}
          <rect x="20" y="66" width="120" height="60" rx="16" fill="#07423f" />
          {COINS.map((c) => (
            <motion.g
              key={c.x}
              initial={still ? { y: 78, opacity: 1 } : { y: -90, opacity: 0 }}
              animate={{ y: 78, opacity: 1 }}
              transition={
                still
                  ? { duration: 0 }
                  : {
                      y: { delay: c.delay, duration: 0.42, ease: [0.5, 0, 0.9, 0.6] },
                      opacity: { delay: c.delay, duration: 0.08 },
                    }
              }
            >
              <circle cx={c.x} cy="30" r="21" fill="#ffb088" />
              <circle cx={c.x} cy="30" r="16" fill="none" stroke="#e8784a" strokeWidth="1.5" />
              <text x={c.x} y="37" textAnchor="middle" fontSize="20" fontWeight="800" fill="#7a3414">
                ₹
              </text>
            </motion.g>
          ))}
          {/* front of the wallet, nudged by each coin */}
          <motion.g
            animate={still ? undefined : { y: [0, 0, 4, 0, 4, 0, 4, 0] }}
            transition={{ duration: 1.5, times: [0, 0.36, 0.41, 0.52, 0.64, 0.75, 0.87, 1] }}
          >
            <rect x="10" y="84" width="140" height="82" rx="20" fill="#ffffff" />
            <path d="M150 108h-30a17 17 0 0 0 0 34h30z" fill="#ffe1d2" />
            <circle cx="122" cy="125" r="6" fill="#0a5f5b" />
          </motion.g>
        </svg>

        <motion.h1
          initial={still ? false : { y: 12, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="text-3xl font-extrabold tracking-tight text-center"
        >
          Chandru&apos;s Wallet
        </motion.h1>
      </motion.div>
    </motion.div>
  );
}
