type OrganicBlobProps = {
  className?: string;
  fill?: string;
  path?: string;
};

const DEFAULT_PATH =
  "M45.2,-52.3C58.1,-38.9,67.8,-22.4,69.5,-4.8C71.2,12.8,65,31.5,52.8,44.2C40.6,56.9,22.5,63.6,2.8,60.5C-16.9,57.4,-33.8,44.5,-47.1,28.9C-60.4,13.3,-70.1,-5.0,-66.8,-21.5C-63.5,-38.0,-47.2,-52.7,-30.1,-58.8C-13.0,-64.9,4.9,-62.4,21.2,-57.1C37.5,-51.8,32.3,-65.7,45.2,-52.3Z";

export function OrganicBlob({
  className = "",
  fill = "#f0efed",
  path = DEFAULT_PATH,
}: OrganicBlobProps) {
  return (
    <svg
      viewBox="0 0 200 200"
      className={`animate-blob-pulse pointer-events-none ${className}`}
      aria-hidden
    >
      <path d={path} fill={fill} transform="translate(100 100)" />
    </svg>
  );
}
