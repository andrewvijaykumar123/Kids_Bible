import type { Metadata } from "next";
import { OrderGame } from "@/components/games/order-game";

export const metadata: Metadata = {
  title: "Story order",
  description: "Put the events of a Bible story back in order.",
};

export default function OrderGamePage() {
  return <OrderGame />;
}
