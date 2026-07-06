export default function DashboardLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#fafaf8]">
      <div className="relative h-px w-24 overflow-hidden bg-[#e5e5e0]">
        <span className="absolute inset-y-0 left-0 w-1/2 animate-[shimmer_1.2s_ease-in-out_infinite] bg-[#0a0a0a]" />
      </div>
    </div>
  );
}
