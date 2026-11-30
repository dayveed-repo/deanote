import { auth, currentUser } from "@clerk/nextjs/server";
import UserSync from "../UserSync";

// Keeps the Clerk user mirrored in our database on every dashboard visit
const DashboardUserSync = async () => {
  try {
    const user = await auth();
    const currentUserData = await currentUser();

    return (
      <UserSync
        isAuthenticated={user.isAuthenticated}
        userData={{
          clerkId: currentUserData?.id,
          email: currentUserData?.primaryEmailAddress?.emailAddress,
          fullName: `${currentUserData?.firstName || ""} ${
            currentUserData?.lastName || ""
          }`.trim(),
          profileImage: currentUserData?.imageUrl || "",
          username: currentUserData?.username || "",
        }}
      />
    );
  } catch (error) {
    console.error("Error syncing user data:", error);
    return <></>;
  }
};

export default DashboardUserSync;
