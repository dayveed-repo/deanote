import DashboardNavbar from "../components/DashboardNavbar";
import DashboardShell from "../components/dashboard/DashboardShell";
import DashboardUserSync from "../components/dashboard/DashboardUserSync";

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
