"use client";

import dynamic from "next/dynamic";

/** WebGL scenes, loaded in the browser only and kept out of each page's first download. */
export const FilmMap = dynamic(() => import("./FilmMap"), { ssr: false });
export const PipelineScene = dynamic(() => import("./PipelineScene"), { ssr: false });
export const WorkspaceMap = dynamic(() => import("./WorkspaceMap"), { ssr: false });
export const ResultsMap = dynamic(() => import("./ResultsMap"), { ssr: false });
export const UsageTowers = dynamic(() => import("./UsageTowers"), { ssr: false });
export const AgentOrb = dynamic(() => import("./AgentOrb"), { ssr: false });
