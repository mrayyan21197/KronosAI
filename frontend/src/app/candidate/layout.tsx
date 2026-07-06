import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Candidate Portal',
  description: 'Secure candidate assessment and scheduling',
  robots: { index: false, follow: false },
};

export default function CandidatePortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="candidate-portal min-h-screen bg-slate-950 text-slate-100">
      {children}
    </div>
  );
}
