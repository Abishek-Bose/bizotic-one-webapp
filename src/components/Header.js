'use client'

import Link from 'next/link'
import { Moon, Sun, Users } from 'lucide-react'
import { useTheme } from '@/components/ThemeProvider'
import NotificationBell from '@/components/NotificationBell'
import HeaderClock from '@/components/HeaderClock'

const roleLabels = {
  admin: 'Admin',
  bdm: 'BDM',
  team_leader: 'Team Leader',
  team_member: 'Team Member',
}

const roleProfilePaths = {
  admin: '/admin/profile',
  bdm: '/bdm/profile',
  team_leader: '/leader/profile',
  team_member: '/member/profile',
}

export default function Header({ user }) {
  const profileHref = roleProfilePaths[user?.role] || '#'
  const { theme, toggleTheme } = useTheme()

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 pl-12 pr-3 md:pl-4 md:pr-4 lg:px-6">
      <HeaderClock />
      <div className="flex items-center gap-2 md:gap-3 min-w-0">
        <button
          onClick={() => window.dispatchEvent(new Event('toggle-active-members'))}
          className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800 transition-colors lg:hidden"
          title="Team members"
        >
          <Users size={18} />
        </button>
        <button
          onClick={toggleTheme}
          className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800 transition-colors"
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        <NotificationBell />
        <span className="hidden sm:inline rounded-full bg-zinc-100 dark:bg-zinc-800 px-3 py-1 text-xs font-medium text-zinc-600 dark:text-zinc-400">
          {roleLabels[user?.role] || user?.role}{user?.designation ? ` · ${user.designation}` : ''}
        </span>
        <Link href={profileHref} className="flex items-center gap-2 md:gap-3 hover:opacity-80 transition-opacity min-w-0">
          <span className="hidden sm:inline truncate max-w-[120px] md:max-w-none text-sm font-medium text-zinc-700 dark:text-zinc-300">{user?.name}</span>
          {user?.profilePicture ? (
            <img
              src={user.profilePicture}
              alt={user.name}
              className="h-8 w-8 rounded-full object-cover"
            />
          ) : (
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-900 dark:bg-zinc-100 text-xs font-medium text-white dark:text-zinc-900">
              {user?.name?.charAt(0)?.toUpperCase()}
            </div>
          )}
        </Link>
      </div>
    </header>
  )
}
