import { notFound } from "next/navigation";

export default async function VisionTest() {
  if (process.env.NODE_ENV !== "development") notFound();
  const { default: Lab } = await import("./Lab");
  return <Lab />;
}
