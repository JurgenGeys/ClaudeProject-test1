"use client";

import { createContext } from "react";

/** `false` while the login form is on screen but may not be used yet (see `LocalDataGuard`). */
export const LoginReadyContext = createContext(true);
