import type { LucideIcon } from 'lucide-react';
import { Badge, EmptyState } from '../components/ui';

interface PlaceholderPageProps {
  title: string;
  description: string;
  phase: string;
  icon?: LucideIcon;
}

export function PlaceholderPage({ title, description, phase, icon }: PlaceholderPageProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2.5">
        <h1 className="text-lg font-semibold tracking-tight text-ink">{title}</h1>
        <Badge variant="neutral">Placeholder — {phase}</Badge>
      </div>
      <p className="text-xs text-ink-muted">{description}</p>
      <EmptyState
        icon={icon}
        title={`${title} is scheduled for ${phase}`}
        description="This view is part of the Phase 04 navigation shell and will connect to live backend services in its dedicated phase."
      />
    </div>
  );
}
