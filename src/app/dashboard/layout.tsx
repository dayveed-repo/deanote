import DashboardNavbar from "../components/DashboardNavbar";
import DashboardShell from "../components/dashboard/DashboardShell";
import DashboardUserSync from "../components/dashboard/DashboardUserSync";

// The navbar reads the Clerk session (headers/cookies), so this segment
// must always render dynamically rather than being prerendered at build.
export const dynamic = "force-dynamic";

export default function Layout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      <DashboardUserSync />
      <DashboardShell topbar={<DashboardNavbar />}>{children}</DashboardShell>
    </>
  );
}
