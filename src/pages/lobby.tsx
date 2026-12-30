import LobbyPage from "../components/lobby-page";

export default function LobbyRoute() {
  return <LobbyPage />;
}

export const getConfig = async () => {
  return {
    render: "static",
  } as const;
};
