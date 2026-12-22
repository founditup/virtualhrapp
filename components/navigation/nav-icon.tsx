'use client';

import { LayoutDashboard, Inbox as InboxIcon, Building2, ListChecks, PackageCheck, BookOpen, Zap, CreditCard, BarChart3, Users, MapPin, ShieldCheck, FileText, CalendarDays } from 'lucide-react';
const navIcons: Record<string, any> = {
  'Command centre': LayoutDashboard,
  'Inbox': InboxIcon,
  'Service requests': FileText,
  'Clients': Building2,
  'Meetings': CalendarDays,
  'Tasks': ListChecks,
  'Deliverables': PackageCheck,
  'Knowledge base': BookOpen,
  'Automations': Zap,
  'Billing': CreditCard,
  'Analytics': BarChart3,
  'People & settings': Users,
  'HR sites': MapPin,
  'Audit log': ShieldCheck,
  'Platform administration': ShieldCheck
};
export function NavIcon({
  label
}: {
  label: string;
}) {
  const Icon = navIcons[label] ?? FileText;
  return <Icon size={15} />;
}
