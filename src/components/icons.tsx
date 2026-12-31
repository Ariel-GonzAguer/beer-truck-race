import type { SVGProps } from "react";

/**
 * Shared drawing contract for the Brewpub icon set: 24px grid, 1.75 stroke,
 * round caps, `currentColor` fill so icons inherit text color. Icons are
 * declared (not arrow functions) per project convention.
 *
 * @example
 * <IconTruck className="h-5 w-5 text-[var(--brewpub-amber)]" />
 */
type IconProps = SVGProps<SVGSVGElement>;

function iconProps(props: IconProps): IconProps {
  return {
    viewBox: "0 0 24 24",
    width: 24,
    height: 24,
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.75,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
    ...props,
  };
}

/**
 * Delivery truck mark: the brand logo (flatbed + cab + wheels).
 *
 * @example
 * <IconTruck className="h-6 w-6" />
 */
export function IconTruck(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M2.5 6.5A1.5 1.5 0 0 1 4 5h8.5a1 1 0 0 1 1 1v9.5H3.5a1 1 0 0 1-1-1Z" />
      <path d="M13.5 8.5H17a1.5 1.5 0 0 1 1.2.6l2.1 2.8a1.5 1.5 0 0 1 .3.9v2.2a1 1 0 0 1-1 1h-1.3" />
      <path d="M13.5 15.5H8.8" />
      <circle cx="6.4" cy="17.4" r="1.9" />
      <circle cx="16.6" cy="17.4" r="1.9" />
      <path d="M8.3 17.4h6.4" />
    </svg>
  );
}

/**
 * Checkered finish flag: race actions (start, results, CTA).
 *
 * @example
 * <IconFinish className="h-4 w-4" />
 */
export function IconFinish(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M5.5 21V3.5" />
      <path d="M5.5 4h12l-2.4 3.6L17.5 11.2h-12" />
      <path d="M9.7 4v7.2" />
      <path d="M5.5 7.6h12" />
    </svg>
  );
}

/**
 * Garage gate: the lobby (where races are hosted).
 *
 * @example
 * <IconGarage className="h-4 w-4" />
 */
export function IconGarage(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M3 20.5V9.5L12 4l9 5.5v11" />
      <path d="M7 20.5V13h10v7.5" />
      <path d="M7 16.75h10" />
    </svg>
  );
}

/**
 * Ticket stub: join codes and invites.
 *
 * @example
 * <IconTicket className="h-4 w-4" />
 */
export function IconTicket(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M3 9.5V7a1.5 1.5 0 0 1 1.5-1.5h15A1.5 1.5 0 0 1 21 7v2.5a2.5 2.5 0 0 0 0 5V17a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17v-2.5a2.5 2.5 0 0 0 0-5Z" />
      <path d="M13.5 6.5v2" />
      <path d="M13.5 11v2" />
      <path d="M13.5 15.5v2" />
    </svg>
  );
}

/**
 * Two drivers: seats and occupancy.
 *
 * @example
 * <IconDrivers className="h-4 w-4" />
 */
export function IconDrivers(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <circle cx="9" cy="8" r="3.25" />
      <path d="M3.5 19.5c.6-3.1 2.8-4.7 5.5-4.7s4.9 1.6 5.5 4.7" />
      <path d="M15.4 5.4a3.25 3.25 0 0 1 0 5.2" />
      <path d="M17.3 14.9c1.8.7 2.9 2.1 3.2 4.6" />
    </svg>
  );
}

/**
 * Chalk scoreboard trophy: wins.
 *
 * @example
 * <IconTrophy className="h-4 w-4" />
 */
export function IconTrophy(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M8 4h8v5a4 4 0 0 1-8 0Z" />
      <path d="M8 5.5H5.5a2.5 2.5 0 0 0 2.8 3" />
      <path d="M16 5.5h2.5a2.5 2.5 0 0 1-2.8 3" />
      <path d="M12 13v4.5" />
      <path d="M8.5 20.5h7" />
    </svg>
  );
}

/**
 * Podium steps: top-3 finishes.
 *
 * @example
 * <IconPodium className="h-4 w-4" />
 */
export function IconPodium(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M3.5 20.5h17" />
      <path d="M6.5 20.5v-6h5v-8h5v14" />
      <path d="M3.5 20.5v-3h3" />
    </svg>
  );
}

/**
 * Stopwatch: best times.
 *
 * @example
 * <IconClock className="h-4 w-4" />
 */
export function IconClock(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <circle cx="12" cy="13" r="7.5" />
      <path d="M12 9.5V13l2.6 1.8" />
      <path d="M9.5 3.5h5" />
      <path d="M12 3.5v2" />
    </svg>
  );
}

/**
 * Steering wheel: the driver profile.
 *
 * @example
 * <IconWheel className="h-4 w-4" />
 */
export function IconWheel(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <circle cx="12" cy="12" r="8.25" />
      <circle cx="12" cy="12" r="2.25" />
      <path d="M12 3.75v6" />
      <path d="m5.5 17.6 4.9-3.7" />
      <path d="m18.5 17.6-4.9-3.7" />
    </svg>
  );
}

/**
 * Envelope: verification emails.
 *
 * @example
 * <IconMail className="h-4 w-4" />
 */
export function IconMail(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <rect x="3.5" y="5.5" width="17" height="13" rx="2" />
      <path d="m4.5 7.5 7.5 5.5 7.5-5.5" />
    </svg>
  );
}

/**
 * Single check: success states.
 *
 * @example
 * <IconCheck className="h-4 w-4" />
 */
export function IconCheck(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  );
}

/**
 * Warning triangle: errors and hints that need action.
 *
 * @example
 * <IconAlert className="h-4 w-4" />
 */
export function IconAlert(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M12 4 21 19.5H3L12 4Z" />
      <path d="M12 10v4" />
      <path d="M12 17.2h.01" />
    </svg>
  );
}

/**
 * Copy to clipboard: room codes.
 *
 * @example
 * <IconCopy className="h-4 w-4" />
 */
export function IconCopy(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <rect x="9" y="9" width="11.5" height="11.5" rx="2" />
      <path d="M15.5 5.5V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8.5a2 2 0 0 0 2 2h.5" />
    </svg>
  );
}

/**
 * Door with arrow: leave / log out.
 *
 * @example
 * <IconDoor className="h-4 w-4" />
 */
export function IconDoor(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M9.5 20.5H5a1.5 1.5 0 0 1-1.5-1.5v-14A1.5 1.5 0 0 1 5 3.5h4.5" />
      <path d="m15.5 16.5 4.5-4.5-4.5-4.5" />
      <path d="M20 12H9.5" />
    </svg>
  );
}

/**
 * Forward arrow: inline links and CTAs.
 *
 * @example
 * <IconArrow className="h-4 w-4" />
 */
export function IconArrow(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M4.5 12h15" />
      <path d="m13.5 6 6 6-6 6" />
    </svg>
  );
}
