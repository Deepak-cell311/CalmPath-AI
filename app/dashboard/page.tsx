"use client"

import { useAuthRedirect } from "@/hooks/use-auth-redirect";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RefreshCw, Users, Activity, Loader2, Menu } from "lucide-react";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { useAuth } from "@/hooks/useAuth";
import { useRouter } from "next/navigation";
import { loadScopedDashboard, ScopedPatient } from "@/lib/scoped-session";

export default function FacilityDashboard() {
  const loading = useAuthRedirect();
  const { user, logout } = useAuth();
  const router = useRouter();
  const [lastUpdated, setLastUpdated] = useState("Not yet");
  const [filteredPatients, setFilteredPatients] = useState<ScopedPatient[]>([]);
  const [status, setStatus] = useState({ totalPatients: 0, positiveStatusPatients: 0 });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [showMobileMenu, setShowMobileMenu] = useState(false);

  const fetchDashboardData = async (signal?: AbortSignal) => {
    setIsLoading(true);
    setError("");
    try {
      const data = await loadScopedDashboard({
        baseUrl: process.env.NEXT_PUBLIC_API_URL || "",
        storage: localStorage,
        signal,
        onSessionExpired: () => {
          if (signal?.aborted) return;
          logout();
          router.replace("/auth/login");
        },
      });
      if (signal?.aborted) return;
      setFilteredPatients(data.patients);
      setStatus({ totalPatients: data.totalPatients, positiveStatusPatients: data.positiveStatusPatients });
      setLastUpdated("Just now");
    } catch {
      if (signal?.aborted) return;
      setFilteredPatients([]);
      setStatus({ totalPatients: 0, positiveStatusPatients: 0 });
      setError("Patient records could not be loaded. Please refresh or sign in again.");
      setLastUpdated("Unavailable");
    } finally {
      if (!signal?.aborted) setIsLoading(false);
    }
  };

  useEffect(() => {
    if (loading || !user) return;
    const controller = new AbortController();
    fetchDashboardData(controller.signal);
    return () => controller.abort();
    // Reload only as verified identity/authorization state changes.
  }, [loading, user]);

  if (loading || !user) return <div>Loading...</div>;

  const statusCards = [
    { title: "Total Patients", value: status.totalPatients, icon: Users, color: "text-blue-600" },
    { title: "Patients with OK/Good Status", value: status.positiveStatusPatients, icon: Activity, color: "text-green-600" },
  ];

  const handleRefresh = () => {
    if (!isLoading) fetchDashboardData();
  };

  return (
    <>
      {/* Mobile-Friendly Header */}
      <header className="bg-white border-b px-4 sm:px-6 py-3 sm:py-4">
        <div className="flex items-center justify-between">
          {/* Logo and Title */}
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="hidden sm:block">
              <SidebarTrigger />
            </div>
            <div>
              <h1 className="text-lg sm:text-2xl font-bold text-gray-900">Facility Dashboard</h1>
              <p className="text-xs sm:text-sm text-gray-600">Patient care management system</p>
            </div>
          </div>
          
          {/* Desktop Controls */}
          <div className="hidden sm:flex items-center gap-4">
            <span className="text-sm text-gray-500">Last updated: {lastUpdated}</span>
            <Button onClick={handleRefresh} disabled={isLoading} className="flex items-center gap-2">
              <RefreshCw className="w-4 h-4" />
              Refresh
            </Button>
          </div>

          {/* Mobile Menu Button */}
          <div className="sm:hidden">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowMobileMenu(!showMobileMenu)}
            >
              <Menu className="w-5 h-5" />
            </Button>
          </div>
        </div>

        {/* Mobile Menu Dropdown */}
        {showMobileMenu && (
          <div className="sm:hidden mt-3 pt-3 border-t border-gray-200">
            <div className="flex flex-col gap-2">
              <div className="text-xs text-gray-500">Last updated: {lastUpdated}</div>
              <Button 
                onClick={() => {
                  handleRefresh();
                  setShowMobileMenu(false);
                }} 
                disabled={isLoading}
                className="flex items-center gap-2 w-full justify-start"
              >
                <RefreshCw className="w-4 h-4" />
                Refresh
              </Button>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="p-4 sm:p-6">
        {user.accountType === "Facility Staff" && (
          <p className="mb-4 text-sm text-gray-600">Showing authorized patient records only. Invited family-member accounts are not listed until the facility-member endpoint is secured.</p>
        )}
        {error && <p role="alert" className="mb-4 text-sm text-red-700">{error}</p>}
        {/* Status Cards - Mobile Responsive */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 mb-6 sm:mb-8">
          {statusCards.map((card, index) => (
            <Card key={index}>
              <CardContent className="p-4 sm:p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs sm:text-sm font-medium text-gray-600 mb-1">{card.title}</p>
                    <p className="text-2xl sm:text-3xl font-bold text-gray-900">
                      {isLoading ? <Loader2 className="w-6 h-6 sm:w-8 sm:h-8 animate-spin text-gray-400" /> : error ? "Unavailable" : card.value}
                    </p>
                  </div>
                  <card.icon className={`w-6 h-6 sm:w-8 sm:h-8 ${card.color}`} />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Invite Usage Statistics */}
        {/* <div className="mb-8">
          <InviteUsageStats />
        </div> */}

        {/* Patient Status Monitor */}
        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <CardTitle className="text-lg sm:text-xl">Patient Status Monitor</CardTitle>
              <p className="text-xs text-gray-500">Recorded statuses, not live monitoring</p>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-8 sm:py-12">
                <Loader2 className="w-6 h-6 sm:w-8 sm:h-8 animate-spin text-gray-400 mx-auto mb-4" />
              </div>
            ) : error ? (
              <p className="p-4 text-center text-gray-600">Patient records are unavailable.</p>
            ) : filteredPatients.length === 0 ? (
              <div className="text-center py-8 sm:py-12">
                <Users className="w-12 h-12 sm:w-16 sm:h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">No patients found</h3>
                <p className="text-sm text-gray-600 mb-4">No patients are currently registered in the system.</p>
                <Button asChild>
                  <a href="/dashboard/patients">Manage Patients</a>
                </Button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                {/* Desktop Table */}
                <table className="hidden sm:table min-w-full divide-y divide-gray-200">
                  <thead>
                    <tr>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Room</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPatients.map((p) => (
                      <tr key={p.id}>
                        <td className="px-4 py-2 whitespace-nowrap">{p.firstName} {p.lastName}</td>
                        <td className="px-4 py-2 whitespace-nowrap">
                          <span className="px-2 py-1 text-xs rounded-full bg-green-100 text-green-800">
                            Patient
                          </span>
                        </td>
                        <td className="px-4 py-2 whitespace-nowrap">{p.status}</td>
                        <td className="px-4 py-2 whitespace-nowrap">{p.roomNumber || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {/* Mobile Cards */}
                <div className="sm:hidden space-y-3">
                  {filteredPatients.map((p) => (
                    <Card key={p.id} className="p-4">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <h3 className="font-medium text-gray-900">{p.firstName} {p.lastName}</h3>
                          <span className="px-2 py-1 text-xs rounded-full bg-green-100 text-green-800">
                            Patient
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-sm text-gray-600">
                          <span>Status: {p.status}</span>
                          <span>Room: {p.roomNumber || '-'}</span>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </>
  )
}