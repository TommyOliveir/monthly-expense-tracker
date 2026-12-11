import { AppSidebar } from "@/features/core/navigation/components/AppSidebar";
import { AppAuthGate } from "@/features/core/auth/components/AppAuthGate";
import { InstallHintBanner } from "@/features/core/pwa/components/InstallHintBanner";

// Every signed-in service (properties, expenses, …) shares this shell: the
// sidebar on desktop and one sign-in gate. The URLs don't include "(app)".
// The install hint sits beside the sidebar here (the root layout skips it),
// as wide as the page below it: each page's <main> sets its own max width.
const AppLayout = ({ children }: LayoutProps<"/">) => {
  return (
    <div className="flex flex-1">
      <AppSidebar />
      <div className="group/page flex min-w-0 flex-1 flex-col">
        <InstallHintBanner className="group-has-[main.max-w-5xl]/page:max-w-5xl group-has-[main.max-w-4xl]/page:max-w-4xl" />
        <AppAuthGate>{children}</AppAuthGate>
      </div>
    </div>
  );
};

export default AppLayout;
