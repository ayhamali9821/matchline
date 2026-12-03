export interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
  /** Small number badge (e.g. things to do). */
  count?: number;
}
