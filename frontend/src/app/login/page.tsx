import { LoginPreviewPanel } from "@/components/auth/login-preview-panel";
import { LoginForm } from "@/components/auth/login-form";

export default function LoginPage() {
  return (
    <div className="font-body flex min-h-screen w-full flex-col bg-[#fafaf8] lg:flex-row">
      <LoginPreviewPanel />
      <LoginForm />
    </div>
  );
}
