import React from 'react';
import {
  AlertTriangle,
  BarChart3,
  Binary,
  Brain,
  Building2,
  CheckCircle2,
  Coins,
  Cpu,
  Database,
  DollarSign,
  FileText,
  FileWarning,
  Gauge,
  Globe,
  Hash,
  Layers,
  Lock,
  MessageSquare,
  RefreshCw,
  Scale,
  Server,
  Shield,
  Smartphone,
  Sparkles,
  Terminal,
  TrendingDown,
  UserMinus,
  Zap,
  type LucideProps,
} from 'lucide-react';
import type { IconName } from '../types/storyboard';

const ICONS: Record<IconName, React.ComponentType<LucideProps>> = {
  Cpu,
  Brain,
  Sparkles,
  Hash,
  Layers,
  MessageSquare,
  Terminal,
  Zap,
  Database,
  Coins,
  Smartphone,
  Binary,
  FileText,
  Gauge,
  Scale,
  TrendingDown,
  Shield,
  AlertTriangle,
  Building2,
  Globe,
  RefreshCw,
  Server,
  Lock,
  UserMinus,
  BarChart3,
  FileWarning,
  DollarSign,
  CheckCircle2,
};

export const IconGlyph: React.FC<{
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
}> = ({ name, size = 28, color = '#18181B', strokeWidth = 2.2 }) => {
  const Comp = ICONS[name] ?? Sparkles;
  return <Comp size={size} color={color} strokeWidth={strokeWidth} />;
};
