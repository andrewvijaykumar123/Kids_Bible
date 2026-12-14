import Image from "next/image";
import { HeartHandshake, QrCode } from "lucide-react";

export function DonationSection() {
  return (
    <section className="donation-section" id="support" aria-labelledby="support-title">
      <div className="donation-copy">
        <span className="eyebrow">
          <HeartHandshake size={15} aria-hidden="true" /> Support the work
        </span>
        <h2 id="support-title">Help this app, and the next one, grow.</h2>
        <p>
          If you would like to support the technology behind Kids Bible, or help us build
          another Christ-centred app, you can contribute using the enclosed UPI QR code.
        </p>
        <p className="donation-reassurance">
          Giving is voluntary. Every child keeps the same stories, guidance, and features
          whether or not a contribution is made.
        </p>
        <p className="donation-support">
          For support or feedback, write to{" "}
          <a href="mailto:wecare@cornerstonetech.co.in">wecare@cornerstonetech.co.in</a>.
        </p>
        <p className="donation-company">
          Kids Bible is a product of Cornerstone Tech Advisory LLP.
        </p>
      </div>

      <div className="donation-card">
        <Image
          className="donation-qr"
          src="/donation-qr.svg"
          alt="UPI QR code for supporting the Kids Bible app"
          width={600}
          height={600}
          sizes="(max-width: 640px) 180px, 210px"
          unoptimized
        />
        <div className="donation-details">
          <strong>
            <QrCode size={15} aria-hidden="true" /> Scan with any UPI app
          </strong>
          <span className="donation-upi">cornerstonetechllp@idfcbank</span>
          <small>Cornerstone Tech Advisory LLP · IDFC FIRST Bank</small>
        </div>
      </div>
    </section>
  );
}
