import {
  BookOpenCheck, ClipboardList, FileText, Globe, LayoutDashboard, Users, type LucideProps,
} from 'lucide-react';

const ICONS = {
  'layout-dashboard': LayoutDashboard,
  'clipboard-list': ClipboardList,
  'file-text': FileText,
  users: Users,
  'book-open-check': BookOpenCheck,
  globe: Globe,
};

export function PanelIcon({ name, ...props }: { name: string } & Omit<LucideProps, 'name'>) {
  const Component = ICONS[name as keyof typeof ICONS] ?? LayoutDashboard;
  return <Component aria-hidden="true" {...props} />;
}
