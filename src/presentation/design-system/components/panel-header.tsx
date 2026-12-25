import * as React from 'react'
import { X } from 'lucide-react'
import { Button } from '@/presentation/design-system/components/button'

interface PanelHeaderProps {
  icon: React.ComponentType<{ className?: string }>
  title: string
  subtitle?: string
  badge?: React.ReactNode
  onClose: () => void
}

export function PanelHeader({
  icon: Icon,
  title,
  subtitle,
  badge,
  onClose,
}: PanelHeaderProps) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-border bg-muted/40 px-5 py-4">
      <div className="flex min-w-0 items-start gap-3">
        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-primary/25 bg-primary/10 text-primary">
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="font-display truncate text-[15px] font-semibold tracking-tight text-foreground">
              {title}
            </h2>
            {badge}
          </div>
          {subtitle && (
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
              {subtitle}
            </p>
          )}
        </div>
      </div>
      <Button
        variant="ghost"
        size="icon"
        onClick={onClose}
        aria-label="Cerrar panel"
        className="h-7.5 w-7.5 shrink-0"
      >
        <X className="h-4 w-4" />
      </Button>
    </div>
  )
}
