const OS_NODES = [
  {
    id: "intake",
    animation: "animate-float-6",
    offset: "-translate-x-8 -translate-y-4",
    content: (
      <>
        <div className="mb-4 flex items-center gap-2">
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-[#0a0a0a] opacity-40" />
            <span className="relative inline-flex size-2 rounded-full bg-[#0a0a0a]" />
          </span>
          <span className="text-xs font-semibold tracking-wider text-[#737373] uppercase">
            Live Activity
          </span>
        </div>
        <p className="text-sm font-bold text-[#0a0a0a]">Application Intake</p>
        <p className="mt-2 text-xs leading-relaxed text-[#737373]">
          New resumes are being reviewed and organized for your team.
        </p>
      </>
    ),
  },
  {
    id: "matching",
    animation: "animate-float-8",
    offset: "translate-x-12 translate-y-6",
    content: (
      <>
        <p className="mb-2 text-xs font-semibold tracking-wider text-[#737373] uppercase">
          Smart Matching
        </p>
        <p className="text-sm font-semibold text-[#0a0a0a]">
          Candidates aligned to open roles
        </p>
        <p className="mt-2 text-xs leading-relaxed text-[#737373]">
          The right applicants surfaced automatically—no manual sorting required.
        </p>
      </>
    ),
  },
  {
    id: "security",
    animation: "animate-float-10",
    offset: "-translate-x-4 translate-y-16",
    content: (
      <>
        <p className="mb-2 text-xs font-semibold tracking-wider text-[#737373] uppercase">
          Your Organization
        </p>
        <p className="text-sm font-bold text-[#0a0a0a]">Secure workspace</p>
        <p className="mt-2 text-xs leading-relaxed text-[#737373]">
          Private, team-only access to your hiring pipeline and candidate data.
        </p>
      </>
    ),
  },
] as const;

export function LoginPreviewPanel() {
  return (
    <aside className="relative hidden overflow-hidden bg-[#f5f5f0] lg:flex lg:w-1/2">
      <p className="absolute top-8 left-8 text-sm font-bold tracking-wider text-[#0a0a0a]">
        KRONOS AI
      </p>

      <div className="relative flex flex-1 items-center justify-center p-12">
        <div className="relative h-[420px] w-full max-w-md">
          {OS_NODES.map((node, index) => (
            <div
              key={node.id}
              className={`glass shadow-floating absolute rounded-[32px] p-6 ${node.animation} ${node.offset}`}
              style={{
                top: `${index * 28}%`,
                left: index === 1 ? "12%" : "0%",
                zIndex: OS_NODES.length - index,
              }}
            >
              {node.content}
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}
