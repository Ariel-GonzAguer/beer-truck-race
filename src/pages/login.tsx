import { LoginForm } from "../components/login-form";

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 px-4 pt-[var(--safe-top)] pb-[var(--safe-bottom)]">
      <LoginForm />
    </main>
  );
}

export const getConfig = async () => {
  return {
    render: "static",
  } as const;
};
