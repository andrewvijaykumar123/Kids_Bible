import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PlanDetail } from "@/components/plans-view";
import { PLANS, planById } from "@/lib/plans";

export const dynamicParams = false;

export function generateStaticParams() {
  return PLANS.map((plan) => ({ id: plan.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const plan = planById(id);
  return plan ? { title: plan.title, description: plan.blurb } : {};
}

export default async function PlanPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!planById(id)) notFound();
  return <PlanDetail id={id} />;
}
