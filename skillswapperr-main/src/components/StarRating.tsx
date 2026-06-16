import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

interface StarRatingProps {
  value: number;
  count?: number;
  size?: number;
  showValue?: boolean;
  className?: string;
}

export function StarRating({
  value,
  count,
  size = 16,
  showValue = true,
  className,
}: StarRatingProps) {
  const rounded = Math.round(value * 2) / 2;
  return (
    <div className={cn("flex items-center gap-1.5", className)}>
      <div className="flex items-center">
        {[1, 2, 3, 4, 5].map((i) => {
          const fill = rounded >= i ? 1 : rounded >= i - 0.5 ? 0.5 : 0;
          return (
            <div key={i} className="relative" style={{ width: size, height: size }}>
              <Star
                size={size}
                className="absolute inset-0 text-muted-foreground/30"
                fill="currentColor"
              />
              {fill > 0 && (
                <div
                  className="absolute inset-0 overflow-hidden"
                  style={{ width: `${fill * 100}%` }}
                >
                  <Star size={size} className="text-warning" fill="currentColor" />
                </div>
              )}
            </div>
          );
        })}
      </div>
      {showValue && (
        <span className="text-sm font-semibold text-foreground">
          {value > 0 ? value.toFixed(1) : "New"}
        </span>
      )}
      {count !== undefined && count > 0 && (
        <span className="text-xs text-muted-foreground">({count})</span>
      )}
    </div>
  );
}

interface StarInputProps {
  value: number;
  onChange: (v: number) => void;
  size?: number;
}

export function StarInput({ value, onChange, size = 28 }: StarInputProps) {
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((i) => (
        <button
          key={i}
          type="button"
          onClick={() => onChange(i)}
          className="transition-transform hover:scale-110"
          aria-label={`Rate ${i} stars`}
        >
          <Star
            size={size}
            className={i <= value ? "text-warning" : "text-muted-foreground/40"}
            fill="currentColor"
          />
        </button>
      ))}
    </div>
  );
}
