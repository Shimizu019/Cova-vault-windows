import { Profile } from "@/pages/Profile";
import { Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "@/components/layout/AppShell";
import { Dashboard } from "@/pages/Dashboard";
import { Credentials } from "@/pages/Credentials";
import { Wallet } from "@/pages/Wallet";
import { MoneyTracker } from "@/pages/MoneyTracker";
import { Savings } from "@/pages/Savings";
import { Notes } from "@/pages/Notes";
import { Tasks } from "@/pages/Tasks";
import { Folders } from "@/pages/Folders";
import { Favorites } from "@/pages/Favorites";
import { Calendar } from "@/pages/Calendar";
import { Schedule } from "@/pages/Schedule";
import { Generator } from "@/pages/Generator";
import { Activity } from "@/pages/Activity";
import { Settings } from "@/pages/Settings";
import { About } from "@/pages/About";

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/credentials" element={<Credentials />} />
        <Route path="/wallet" element={<Wallet />} />
        <Route path="/money-tracker" element={<Navigate to="/wallet-tracker" replace />} />
        <Route path="/wallet-tracker" element={<MoneyTracker />} />
        <Route path="/savings" element={<Savings />} />
        <Route path="/notes" element={<Notes />} />
        <Route path="/tasks" element={<Tasks />} />
        <Route path="/folders" element={<Folders />} />
        <Route path="/favorites" element={<Favorites />} />
        <Route path="/calendar" element={<Calendar />} />
        <Route path="/schedule" element={<Schedule />} />
        <Route path="/generator" element={<Generator />} />
        <Route path="/activity" element={<Activity />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/about" element={<About />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Route>
    </Routes>
  );
}
