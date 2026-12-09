import { AppSidebar } from "@/features/navigation/components/AppSidebar";
import { AppAuthGate } from "@/features/auth/components/AppAuthGate";

// Every signed-in service (properties, expenses, …) shares this shell: the
// sidebar on desktop and one sign-in gate. The URLs don't include "(app)".
const AppLayout = ({ children }: LayoutProps<"/">) => {
  return (
    <div className="flex flex-1">
      <AppSidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <AppAuthGate>{children}</AppAuthGate>
      </div>
    </div>
  );
};

export default AppLayout;
