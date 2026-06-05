"use client";

import { useMemo, type ReactNode } from "react";
import { useSession } from "@/lib/auth-client";
import { LocalProjectData } from "./local";
import { ProjectDataContext, type ProjectData } from "./project-data";
import { createAppClient, RemoteProjectData } from "./remote";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

/** Picks the data source by auth state: signed-in → server (tRPC), guest → browser-local. */
export function ProjectDataProvider({ children }: { children: ReactNode }) {
  const { data: session } = useSession();
  const signedIn = Boolean(session?.user);

  const remote = useMemo(() => new RemoteProjectData(createAppClient(apiUrl)), []);
  const local = useMemo(() => new LocalProjectData(), []);
  const value: ProjectData = signedIn ? remote : local;

  return <ProjectDataContext.Provider value={value}>{children}</ProjectDataContext.Provider>;
}
