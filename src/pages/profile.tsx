import ProfilePage from "../components/profile-page";

export default function ProfileRoute() {
  return <ProfilePage />;
}

export const getConfig = async () => {
  return {
    render: "static",
  } as const;
};
