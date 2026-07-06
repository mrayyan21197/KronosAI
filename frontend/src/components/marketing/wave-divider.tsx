type WaveDividerProps = {
  fill?: string;
  className?: string;
};

export function WaveDivider({
  fill = "#ffffff",
  className = "",
}: WaveDividerProps) {
  return (
    <div className={`w-full overflow-hidden leading-none ${className}`}>
      <svg
        viewBox="0 0 1440 80"
        preserveAspectRatio="none"
        className="block h-20 w-full"
        aria-hidden
      >
        <path
          d="M0,80 C240,0 480,80 720,40 C960,0 1200,80 1440,40 L1440,80 L0,80 Z"
          fill={fill}
        />
      </svg>
    </div>
  );
}
