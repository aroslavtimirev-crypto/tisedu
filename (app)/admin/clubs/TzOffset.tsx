"use client";
import { useEffect, useState } from "react";

// передаём смещение пояса браузера, чтобы время встречи сохранилось точно
export default function TzOffset() {
  const [v, setV] = useState(0);
  useEffect(() => setV(new Date().getTimezoneOffset()), []);
  return <input type="hidden" name="tz_offset" value={v} readOnly />;
}
