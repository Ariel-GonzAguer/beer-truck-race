import { VerifyStatus } from "../components/verify-status";

export default function VerifyPage() {
  return <VerifyStatus />;
}

export const getConfig = async () => {
  return {
    render: "static",
  } as const;
};
