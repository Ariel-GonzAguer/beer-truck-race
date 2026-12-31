import { LoginForm } from "../components/login-form";

export default function LoginPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-8">
      <LoginForm />
    </main>
  );
}

export const getConfig = async () => {
  return {
    render: "static",
  } as const;
};
