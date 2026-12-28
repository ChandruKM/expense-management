import { categoryStyle } from "./categories";

interface CategoryIconProps {
  category?: string;
  style?: ReturnType<typeof categoryStyle>;
}

export function CategoryIcon({ category = "Other", style }: CategoryIconProps) {
  const { Icon, color } = style ?? categoryStyle(category);
  return (
    <span
      className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0"
      style={{ backgroundColor: `${color}22`, color }}
    >
      <Icon size={18} />
    </span>
  );
}
