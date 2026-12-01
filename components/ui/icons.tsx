import React from 'react';

// Line icons drawn on a 24px grid. Decorative by default; give the button around them an aria-label.
type IconProps = { className?: string; size?: number; strokeWidth?: number; title?: string };

const make = (paths: React.ReactNode) =>
  function Icon({ className, size = 18, strokeWidth = 1.75, title }: IconProps) {
    return (
      <svg
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden={title ? undefined : true}
        role={title ? 'img' : undefined}
        aria-label={title}
        focusable="false"
      >
        {paths}
      </svg>
    );
  };

export const PlusIcon = make(<path d="M12 5v14M5 12h14" />);
export const LayersIcon = make(<path d="M12 3l9 5-9 5-9-5 9-5zM3 13l9 5 9-5" />);
export const TypeIcon = make(<path d="M4 7V5h16v2M9 19h6M12 5v14" />);
export const ImageIcon = make(<path d="M4 5h16v14H4zM20 15l-5-5-9 9M8.5 7.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 1 0 0-3z" />);
export const ButtonIcon = make(<path d="M3 8h18v8H3zM8 12h8" />);
export const ShareIcon = make(<path d="M18 2a3 3 0 1 0 0 6 3 3 0 1 0 0-6zM6 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6zM18 16a3 3 0 1 0 0 6 3 3 0 1 0 0-6zM8.6 13.5l6.8 4M15.4 6.5l-6.8 4" />);
export const ContactIcon = make(<path d="M3 5h18v14H3zM8 8.75a1.75 1.75 0 1 0 0 3.5 1.75 1.75 0 1 0 0-3.5zM5 16.5c.6-1.6 1.7-2.5 3-2.5s2.4.9 3 2.5M14 10h4M14 14h4" />);
export const ColumnsIcon = make(<path d="M4 5h16v14H4zM12 5v14" />);
export const GroupIcon = make(<path d="M4 5h16v14H4zM8 9h8M8 13h5" />);
export const DividerIcon = make(<path d="M3 12h18" />);
export const SpaceIcon = make(<path d="M12 4v16M8 8l4-4 4 4M8 16l4 4 4-4" />);
export const UndoIcon = make(<path d="M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3" />);
export const RedoIcon = make(<path d="M15 14l5-5-5-5M20 9H10a6 6 0 0 0 0 12h3" />);
export const CheckIcon = make(<path d="M5 12l5 5L20 7" />);
export const ArrowUpIcon = make(<path d="M12 19V5M5 12l7-7 7 7" />);
export const ArrowDownIcon = make(<path d="M12 5v14M19 12l-7 7-7-7" />);
export const ArrowRightIcon = make(<path d="M5 12h14M13 6l6 6-6 6" />);
export const ArrowLeftIcon = make(<path d="M19 12H5M11 6l-6 6 6 6" />);
export const DuplicateIcon = make(<path d="M9 9h11v11H9zM5 15H4V4h11v1" />);
export const TrashIcon = make(<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />);
export const MonitorIcon = make(<path d="M3 4h18v12H3zM8 20h8M12 16v4" />);
export const PhoneDeviceIcon = make(<path d="M7 2h10v20H7zM11 18h2" />);
export const MailIcon = make(<path d="M3 5h18v14H3zM3 6l9 7 9-7" />);
export const GlobeIcon = make(<path d="M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18zM3 12h18M12 3c2.5 2.6 3.5 5.6 3.5 9s-1 6.4-3.5 9c-2.5-2.6-3.5-5.6-3.5-9s1-6.4 3.5-9z" />);
export const UploadIcon = make(<path d="M12 16V4M7 9l5-5 5 5M4 16v4h16v-4" />);
export const DownloadIcon = make(<path d="M12 4v12M7 11l5 5 5-5M4 20h16" />);
export const CodeIcon = make(<path d="M8 8l-4 4 4 4M16 8l4 4-4 4" />);
export const AlertIcon = make(<path d="M12 3l10 18H2L12 3zM12 10v4M12 17.5v.01" />);
export const InfoIcon = make(<path d="M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18zM12 11v5M12 7.5v.01" />);
export const ChevronLeftIcon = make(<path d="M15 18l-6-6 6-6" />);
export const ChevronRightIcon = make(<path d="M9 18l6-6-6-6" />);
export const ChevronDownIcon = make(<path d="M6 9l6 6 6-6" />);
export const CloseIcon = make(<path d="M6 6l12 12M18 6L6 18" />);
export const SunIcon = make(<path d="M12 8a4 4 0 1 0 0 8 4 4 0 1 0 0-8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />);
export const MoonIcon = make(<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />);
export const SystemIcon = make(<path d="M3 4h18v12H3zM8 20h8M12 16v4M3 12h18" />);
export const GripIcon = make(<path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" />);
export const SheetIcon = make(<path d="M4 4h16v16H4zM4 10h16M4 15h16M10 4v16" />);
export const BookmarkIcon = make(<path d="M6 3h12v18l-6-4-6 4z" />);
export const FolderIcon = make(<path d="M3 6h7l2 2h9v11H3z" />);
export const UserIcon = make(<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 3a4 4 0 1 0 0 8 4 4 0 1 0 0-8z" />);
export const UsersIcon = make(<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 3a4 4 0 1 0 0 8 4 4 0 1 0 0-8zM23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />);
export const PencilIcon = make(<path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4" />);
export const SignatureIcon = make(<path d="M3 16c2-6 4-9 5-9s1 6 2 6 2-4 3-4 1 3 2 3 2-1 6-2" />);
export const PaletteIcon = make(<path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.7-.8 1.7-1.7 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-.9.8-1.7 1.7-1.7H16a5 5 0 0 0 5-5c0-4-4-7.2-9-7.2zM7.5 12.5h.01M9.5 8h.01M14.5 8h.01M17 11.5h.01" />);
export const EyeIcon = make(<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6z" />);
