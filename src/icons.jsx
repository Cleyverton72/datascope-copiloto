import React from "react";

function icon(paths) {
  return function Icon({ size = 24, strokeWidth = 2, ...props }) {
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
        aria-hidden="true"
        {...props}
      >
        {paths}
      </svg>
    );
  };
}

export const ArrowUpRight = icon(<><path d="M7 17 17 7"/><path d="M7 7h10v10"/></>);
export const BarChart3 = icon(<><path d="M3 3v18h18"/><path d="M7 16v-3"/><path d="M12 16V8"/><path d="M17 16V5"/></>);
export const Bot = icon(<><rect x="4" y="7" width="16" height="12" rx="3"/><path d="M12 3v4"/><path d="M8 12h.01M16 12h.01"/><path d="M9 16h6"/></>);
export const Check = icon(<path d="m5 12 4 4L19 6"/>);
export const ChevronDown = icon(<path d="m6 9 6 6 6-6"/>);
export const CircleDollarSign = icon(<><circle cx="12" cy="12" r="9"/><path d="M16 8h-6a2 2 0 0 0 0 4h4a2 2 0 0 1 0 4H8"/><path d="M12 6v12"/></>);
export const Clock3 = icon(<><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>);
export const Database = icon(<><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/></>);
export const Download = icon(<><path d="M12 4v12M7 11l5 5 5-5"/><path d="M5 20h14"/></>);
export const FileSpreadsheet = icon(<><path d="M6 2h9l4 4v16H6z"/><path d="M14 2v5h5"/><path d="M9 12h7M9 16h7M12 10v8"/></>);
export const HelpCircle = icon(<><circle cx="12" cy="12" r="9"/><path d="M9.8 9a2.5 2.5 0 1 1 3.3 2.4c-.8.3-1.1.8-1.1 1.6"/><path d="M12 17h.01"/></>);
export const LayoutDashboard = icon(<><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/></>);
export const Menu = icon(<><path d="M4 7h16M4 12h16M4 17h16"/></>);
export const MessageSquareText = icon(<><path d="M20 15a4 4 0 0 1-4 4H8l-4 3V7a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4z"/><path d="M8 8h8M8 12h6"/></>);
export const Package = icon(<><path d="m12 3 9 5-9 5-9-5z"/><path d="m3 8 9 5 9-5v8l-9 5-9-5z"/><path d="M12 13v8"/></>);
export const Plug = icon(<><path d="m8 12 8-8M14 3l7 7M4 14l6 6"/><path d="m5 13 6 6-2 2a4 4 0 0 1-6-6z"/></>);
export const Search = icon(<><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></>);
export const Send = icon(<><path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/></>);
export const Settings = icon(<><circle cx="12" cy="12" r="3"/><path d="M19 12a7 7 0 0 0-.1-1l2-1.5-2-3.4-2.4 1A7 7 0 0 0 15 6l-.3-2.6h-4L10.4 6A7 7 0 0 0 9 7.1l-2.4-1-2 3.4 2 1.5a7 7 0 0 0 0 2l-2 1.5 2 3.4 2.4-1A7 7 0 0 0 10.4 18l.3 2.6h4L15 18a7 7 0 0 0 1.5-1.1l2.4 1 2-3.4-2-1.5a7 7 0 0 0 .1-1z"/></>);
export const ShieldCheck = icon(<><path d="M12 3 20 6v6c0 5-3.4 8-8 10-4.6-2-8-5-8-10V6z"/><path d="m8.5 12 2.2 2.2 4.8-5"/></>);
export const ShoppingBag = icon(<><path d="M5 8h14l-1 13H6z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/></>);
export const Sparkles = icon(<><path d="m12 3 1.2 3.8L17 8l-3.8 1.2L12 13l-1.2-3.8L7 8l3.8-1.2z"/><path d="m19 14 .7 2.3L22 17l-2.3.7L19 20l-.7-2.3L16 17l2.3-.7z"/></>);
export const TrendingUp = icon(<><path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/></>);
export const Upload = icon(<><path d="M12 16V4M7 9l5-5 5 5"/><path d="M5 20h14"/></>);
export const Users = icon(<><circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2"/><path d="M16 15a5 5 0 0 1 5 5"/></>);
export const X = icon(<><path d="M6 6l12 12M18 6 6 18"/></>);
export const Zap = icon(<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>);
