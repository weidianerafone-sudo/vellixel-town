"use client";

import dynamic from "next/dynamic";
import LoadingScreen from "./LoadingScreen";

const IslandCanvas = dynamic(() => import("./IslandCanvas"), { ssr: false });

export default function IslandLoader() {
  return (
    <>
      <IslandCanvas />
      <LoadingScreen />
    </>
  );
}
