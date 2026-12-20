import { ChevronLeft, ChevronRight } from "lucide-react";
import type { SwipeDirection } from "../../../shared/hooks/useHorizontalSwipe.ts";
import styles from "./BottomNav.module.css";

interface BottomNavArrowProps {
  direction: SwipeDirection;
  label: string;
  onClick: () => void;
  ref: React.Ref<HTMLButtonElement>;
}

/** Стрілка нижньої панелі: гортає групи розділів у свій бік (ADR-031). */
export function BottomNavArrow({
  direction,
  label,
  onClick,
  ref,
}: BottomNavArrowProps): React.JSX.Element {
  const Icon = direction === "previous" ? ChevronLeft : ChevronRight;
  return (
    <button ref={ref} type="button" className={styles.arrow} aria-label={label} onClick={onClick}>
      <Icon className={styles.arrowIcon} aria-hidden="true" />
    </button>
  );
}
