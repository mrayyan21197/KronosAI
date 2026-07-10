export const springEntrance = {
  type: "spring" as const,
  stiffness: 200,
  damping: 25,
};

/** Tactile editorial easing: cubic-bezier(0.34, 1.56, 0.64, 1) */
export const editorialEase = [0.34, 1.56, 0.64, 1] as const;

export const editorialTransition = {
  duration: 0.4,
  ease: editorialEase,
};

export const editorialStagger = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

export const editorialItem = {
  hidden: { opacity: 0, y: 12 },
  show: {
    opacity: 1,
    y: 0,
    transition: editorialTransition,
  },
};

export const floatAnimation = {
  y: [-10, 10, -10],
  rotate: [-1, 2, -1],
  transition: {
    duration: 10,
    repeat: Infinity,
    ease: "easeInOut" as const,
  },
};
