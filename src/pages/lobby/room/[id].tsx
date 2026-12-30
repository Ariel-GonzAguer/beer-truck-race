import type { PageProps } from "waku/router";

import RoomPage from "../../../components/room-page";

export default function RoomRoute({ params }: PageProps<"/lobby/room/[id]">) {
  return <RoomPage roomId={params.id} />;
}

export const getConfig = async () => {
  return {
    render: "dynamic",
  } as const;
};
