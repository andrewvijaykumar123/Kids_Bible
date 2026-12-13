import { cn } from "@/lib/utils";
import { COMPANY_NAME, PRODUCT_NAME } from "@/lib/brand";

export function ProductSignature({ className }: { className?: string }) {
  return (
    <p className={cn("product-signature", className)}>
      <span className="signature-product">{PRODUCT_NAME}</span>
      <span aria-hidden="true">·</span>
      <span>
        A product of <strong>{COMPANY_NAME}</strong>
      </span>
      <span className="signature-contact">
        To share feedback or ask for support, write to{" "}
        <a href="mailto:wecare@cornerstonetech.co.in">wecare@cornerstonetech.co.in</a>
      </span>
    </p>
  );
}
