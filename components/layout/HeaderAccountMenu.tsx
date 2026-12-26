"use client";

import dynamic from "next/dynamic";

// Signed-out visitors never open this menu, so its code stays out of the public page load.
// A client component has to do the import: Next.js does not split it from a server component.
const HeaderAccountMenu = dynamic(() => import("./AccountMenu"));
export default HeaderAccountMenu;
