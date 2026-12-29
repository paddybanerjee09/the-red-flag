// The same pool list drives the writer rules, strict schema and runtime check.
export function pools(attraction: string): ("male" | "female")[] {
  if (attraction === "Male") return ["male"];
  if (attraction === "Female") return ["female"];
  if (attraction === "Both" || attraction === "Other") return ["male", "female"];
  throw new Error("Invalid attraction");
}

export function clockText(value: string) {
  const hour = Number(value.slice(0, 2));
  return (hour % 12 || 12) + ":" + value.slice(3) + (hour < 12 ? " a.m." : " p.m.");
}
