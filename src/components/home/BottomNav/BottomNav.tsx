import { Link } from '@tanstack/react-router'
import { ActionIcon, Group, Paper, Stack, Text, useMantineTheme } from '@mantine/core'
import {
  IconBook2,
  IconHome2,
  IconListCheck,
  IconUserCircle,
  IconUserShield,
  IconUsers,
} from '@tabler/icons-react'
import { getHomeThemeTokens } from '../home-theme'
import type { BottomNavItem } from '../home-dashboard.types'

interface BottomNavProps {
  items: Array<BottomNavItem>
  activeItemId: BottomNavItem['id']
  fixed?: boolean
}

const bottomNavIcons = {
  home: IconHome2,
  lessons: IconBook2,
  students: IconUsers,
  work: IconListCheck,
  admin: IconUserShield,
  profile: IconUserCircle,
} as const

export function BottomNav({
  items,
  activeItemId,
  fixed = true,
}: BottomNavProps) {
  const theme = useMantineTheme()
  const homeTokens = getHomeThemeTokens(theme)
  const itemMinWidth = items.length > 3 ? 64 : 84
  // Items keep their width where there is room and share the bar evenly on
  // narrow phones, so the last item never ends up off screen.
  const itemShare = `calc((100% - ${(items.length - 1) * 4}px) / ${items.length})`

  return (
    <Paper
      p="sm"
      style={{
        position: fixed ? 'fixed' : 'static',
        left: fixed ? 0 : undefined,
        right: fixed ? 0 : undefined,
        bottom: fixed ? 0 : undefined,
        zIndex: fixed ? 30 : undefined,
        borderTop: fixed ? `1px solid ${theme.colors.gray[3]}` : undefined,
        backdropFilter: fixed ? theme.other.glass.backdropBlur : undefined,
        WebkitBackdropFilter: fixed ? theme.other.glass.backdropBlur : undefined,
        backgroundColor: fixed
          ? `color-mix(in srgb, ${theme.white} 84%, transparent)`
          : theme.white,
        boxShadow: fixed ? '0 -12px 28px rgba(25, 28, 26, 0.08)' : theme.shadows.sm,
      }}
    >
      <Group
        justify="space-around"
        align="stretch"
        wrap="nowrap"
        gap={4}
        style={{
          marginInline: 'auto',
          maxWidth: homeTokens.bottomNavMaxWidth,
        }}
      >
        {items.map((item) => {
          const isActive = item.id === activeItemId
          const Icon = bottomNavIcons[item.icon]
          const ariaCurrent = isActive ? ('page' as const) : undefined
          const content = (
            <Stack align="center" gap={2}>
              <Icon size={20} />
              <Text
                c={
                  isActive ? 'white' : theme.other.semanticColors.onSurfaceVariant
                }
                fw={isActive ? 700 : 500}
                size="xs"
                ta="center"
                lh={1.2}
              >
                {item.label}
              </Text>
            </Stack>
          )

          const sharedProps = {
            'aria-current': ariaCurrent,
            'aria-label': item.label,
            color: isActive ? 'primary' : 'gray',
            radius: homeTokens.iconRadius,
            size: 'auto' as const,
            styles: {
              root: {
                flex: '0 1 auto',
                minWidth: `min(${itemMinWidth}px, ${itemShare})`,
                minHeight: 62,
                height: 'auto',
                // Narrow side padding leaves room for the label before it wraps.
                padding: 'var(--mantine-spacing-xs) 4px',
                // Long labels wrap; icons stay level across items.
                alignItems: 'flex-start',
                color: isActive ? theme.white : undefined,
                backgroundColor: isActive ? theme.colors.primary[6] : 'transparent',
              },
            },
            variant: 'transparent' as const,
          }

          if (item.to) {
            return (
              <ActionIcon
                {...sharedProps}
                key={item.id}
                component={Link}
                to={item.to}
              >
                {content}
              </ActionIcon>
            )
          }

          return (
            <ActionIcon
              {...sharedProps}
              key={item.id}
              disabled
              aria-disabled="true"
            >
              {content}
            </ActionIcon>
          )
        })}
      </Group>
    </Paper>
  )
}
