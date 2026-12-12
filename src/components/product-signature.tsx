import { cn } from "@/lib/utils";

export function ProductSignature({ className }: { className?: string }) {
  return (
    <p className={cn("product-signature", className)}>
      <span className="signature-product">Kids Bible</span>
      <span aria-hidden="true">·</span>
      <span>
        A product of <strong>Cornerstone Tech</strong>
      </span>
    </p>
  );
}
