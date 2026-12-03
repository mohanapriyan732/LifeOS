import {
  CalendarDays,
  FolderKanban,
  GraduationCap,
  LayoutDashboard,
  ListChecks,
  Repeat2,
  StickyNote,
  Target,
  Wallet,
} from 'lucide-react';

export const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [
      {
        label: 'Dashboard',
        to: '/',
        icon: LayoutDashboard,
        enabled: true,
      },
    ],
  },
  {
    label: 'Plan',
    items: [
      { label: 'Tasks', to: '/tasks', icon: ListChecks, enabled: true },
      { label: 'Projects', to: '/projects', icon: FolderKanban, enabled: true },
      { label: 'Calendar', to: '/calendar', icon: CalendarDays, enabled: true },
    ],
  },
  {
    label: 'Grow',
    items: [
      { label: 'Study', to: '/study', icon: GraduationCap, enabled: true },
      { label: 'Habits', to: '/habits', icon: Repeat2, enabled: true },
      { label: 'Goals', to: '/goals', icon: Target, enabled: true },
    ],
  },
  {
    label: 'Life',
    items: [
      { label: 'Finance', to: '/finance', icon: Wallet, enabled: true },
      { label: 'Notes', to: '/notes', icon: StickyNote, enabled: true },
    ],
  },
];
