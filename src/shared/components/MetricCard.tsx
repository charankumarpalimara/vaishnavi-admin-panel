import React from "react";

export interface MetricCardProps {
  label: string;
  value: React.ReactNode;
  icon?: React.ReactNode;
  subtitle?: React.ReactNode;
  valueClassName?: string;
  className?: string;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  label,
  value,
  icon,
  subtitle,
  valueClassName = "text-stone-900",
  className = "",
}) => {
  return (
    <div
      className={`bg-white p-5 rounded-md border border-stone-200/80 shadow-2xs ${className}`}
    >
      <div className="flex items-center justify-between text-stone-500 text-xs sm:text-sm font-normal gap-2">
        <span className="truncate">{label}</span>
        {icon && <span className="shrink-0">{icon}</span>}
      </div>
      <div
        className={`mt-2 text-2xl sm:text-3xl font-medium font-serif ${valueClassName}`}
      >
        {value}
      </div>
      {subtitle && (
        <div className="text-xs sm:text-sm text-stone-500 mt-1 font-normal">
          {subtitle}
        </div>
      )}
    </div>
  );
};
