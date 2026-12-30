import type { PageProps } from "waku/router";

import RaceBody from "../../components/race-body";

export default function RaceRoute({ params }: PageProps<"/race/[raceId]">) {
  return <RaceBody raceId={params.raceId} />;
}

export const getConfig = async () => {
  return {
    render: "dynamic",
  } as const;
};
