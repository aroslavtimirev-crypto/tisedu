"use client";
import { useTransition } from "react";
import { cancelOrder, markPaid } from "../actions";

export default function OrderButtons({ id }: { id: string }) {
  const [pending, start] = useTransition();
  return (
    <span className="flex gap-2">
      <button className="btn-primary" disabled={pending} onClick={() => confirm("Подтвердить, что деньги получены? Уроки начислятся ученику.") && start(async () => { await markPaid(id); })}>Оплачено</button>
      <button className="btn-ghost" disabled={pending} onClick={() => confirm("Отменить заявку?") && start(async () => { await cancelOrder(id); })}>Отменить</button>
    </span>
  );
}
