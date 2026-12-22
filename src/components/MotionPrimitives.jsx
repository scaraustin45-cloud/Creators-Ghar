import { motion } from 'framer-motion';

export const STUDIO_EASE = [0.22, 1, 0.36, 1];

export function HeroEntrance({ children, className = '' }) {
  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: 0.1,
            delayChildren: 0.08,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function HeroItem({ children, className = '' }) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 24, scale: 0.98 },
        visible: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: { duration: 0.6, ease: STUDIO_EASE },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function ScrollReveal({ children, className = '', delay = 0, y = 24 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{ duration: 0.55, delay, ease: STUDIO_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function HoverCard({ children, className = '', index = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{
        duration: 0.42,
        delay: Math.min(index * 0.05, 0.35),
        ease: STUDIO_EASE,
      }}
      whileHover={{
        y: -5,
        transition: { type: 'spring', stiffness: 380, damping: 26 },
      }}
      whileTap={{ scale: 0.99 }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function RoleChoiceCard({
  icon,
  title,
  subtitle,
  badge,
  onClick,
  variant = 'gold',
}) {
  const isGold = variant === 'gold';
  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileHover={{ y: -4, scale: 1.015 }}
      whileTap={{ scale: 0.975 }}
      transition={{ type: 'spring', stiffness: 420, damping: 26 }}
      className={`group relative flex w-full cursor-pointer items-center justify-between gap-4 rounded-2xl border p-5 text-left transition-colors ${
        isGold
          ? 'border-amber-400/40 bg-gradient-to-br from-amber-400/15 via-[#121629] to-[#0B0F19] text-white hover:border-amber-300/80 hover:shadow-lg hover:shadow-amber-500/15'
          : 'border-white/15 bg-white/[0.04] text-white backdrop-blur-md hover:border-amber-300/50 hover:bg-white/[0.08]'
      }`}
    >
      <div className="flex items-center gap-4">
        <motion.div
          whileHover={{ rotate: [0, -8, 8, 0], scale: 1.12 }}
          transition={{ duration: 0.35, ease: STUDIO_EASE }}
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border ${
            isGold
              ? 'border-amber-300/40 bg-amber-400 text-[#050712]'
              : 'border-white/15 bg-white/10 text-amber-300'
          }`}
        >
          {icon}
        </motion.div>
        <div>
          {badge && (
            <span className="text-[11px] font-bold uppercase tracking-widest text-amber-300/90">
              {badge}
            </span>
          )}
          <div className="text-lg font-extrabold tracking-tight text-white">
            {title}
          </div>
          <p className="mt-0.5 text-xs text-stone-300">{subtitle}</p>
        </div>
      </div>

      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/5 text-amber-300 transition-transform duration-300 group-hover:translate-x-1 group-hover:border-amber-300/60 group-hover:bg-amber-400 group-hover:text-[#050712]">
        →
      </span>
    </motion.button>
  );
}