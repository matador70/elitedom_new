import { useEffect, useState } from "react";
import { message } from "@/lib/admin-console-format";

export function useAdminRemote<T>(loader: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    void loader().then(
      (result) => {
        if (!active) return;
        setData(result);
        setError("");
      },
      (reason: unknown) => {
        if (active) setError(message(reason));
      },
    );
    return () => { active = false; };
  }, [loader]);

  return { data, setData, error, setError };
}
