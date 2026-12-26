"use client";

import dynamic from "next/dynamic";
import { useEffect } from "react";
import { wakeInstall } from "../state/install";
import LoadingScreen from "./LoadingScreen";

const IslandCanvas = dynamic(() => import("./IslandCanvas"), { ssr: false });

export default function IslandLoader() {
  useEffect(() => wakeInstall(), []);
  return (
    <>
      <IslandCanvas />
      <LoadingScreen />
    </>
  );
}
