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
      { label: 'Tasks', to: '/tasks', icon: ListChecks, enabled: false },
      { label: 'Projects', to: '/projects', icon: FolderKanban, enabled: false },
      { label: 'Calendar', to: '/calendar', icon: CalendarDays, enabled: false },
    ],
  },
  {
    label: 'Grow',
    items: [
      { label: 'Study', to: '/study', icon: GraduationCap, enabled: false },
      { label: 'Habits', to: '/habits', icon: Repeat2, enabled: false },
      { label: 'Goals', to: '/goals', icon: Target, enabled: false },
    ],
  },
  {
    label: 'Life',
    items: [
      { label: 'Finance', to: '/finance', icon: Wallet, enabled: false },
      { label: 'Notes', to: '/notes', icon: StickyNote, enabled: false },
    ],
  },
];
