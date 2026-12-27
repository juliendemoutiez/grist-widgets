import type { ProjectColor } from '../hooks/useTodoData';

export function ProjectDot({ color, className }: { color?: ProjectColor; className: string }) {
  return (
    <span
      className={className}
      style={color ? { backgroundColor: color.fill, boxShadow: `0 0 0 2px ${color.text}60` } : undefined}
    />
  );
}
