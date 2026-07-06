export const springEntrance = {
  type: "spring" as const,
  stiffness: 200,
  damping: 25,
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
