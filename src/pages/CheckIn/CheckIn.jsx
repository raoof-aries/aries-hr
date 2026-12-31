import { useState } from "react";
import { LuQrCode } from "react-icons/lu";
import QrScannerModal from "../../components/QrScannerModal/QrScannerModal";
import {
  clearTestCheckIns,
  getCheckIn,
  submitCheckIn,
} from "../../services/checkInService";
import CheckInResult from "./CheckInResult";
import "./CheckIn.css";

export default function CheckIn() {
  const [scannedCode, setScannedCode] = useState("");
  const [result, setResult] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [isCleared, setIsCleared] = useState(false);

  const handleScanNext = () => {
    setScannedCode("");
    setResult(null);
    setError("");
    setIsCleared(false);
  };

  // Resolves to true when the scan is accepted, which stops the scanner.
  const handleDetected = async (code) => {
    try {
      const existing = await getCheckIn(code);
      setError("");
      if (existing) {
        setResult({ alreadyCheckedIn: true, record: existing });
      } else {
        setScannedCode(code);
      }
      return true;
    } catch {
      setError("Could not read this check-in. Please scan again.");
      return false;
    }
  };

  const handleCheckIn = async () => {
    setIsSubmitting(true);
    setError("");
    try {
      setResult(await submitCheckIn(scannedCode));
    } catch {
      setError("Check-in failed. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClear = () => {
    clearTestCheckIns();
    setIsCleared(true);
  };

  if (result) {
    return (
      <div className="checkInPage">
        <CheckInResult result={result} onScanNext={handleScanNext} />
      </div>
    );
  }

  if (scannedCode) {
    return (
      <div className="checkInPage">
        <section className="checkInCard">
          <div className="checkInConfirmHero">
            <span className="checkInConfirmIcon" aria-hidden="true">
              <LuQrCode size={40} />
            </span>
            <h2 className="checkInTitle">Ready to check in</h2>
          </div>
          <div className="checkInBody">
            <dl className="checkInDetails">
              <div>
                <dt>QR code</dt>
                <dd className="checkInCode">{scannedCode}</dd>
              </div>
            </dl>
            {error && (
              <p className="checkInError" role="alert">
                {error}
              </p>
            )}
            <button
              type="button"
              className="checkInButton checkInButtonPrimary"
              onClick={handleCheckIn}
              disabled={isSubmitting}
            >
              {isSubmitting ? "Checking in..." : "Check in"}
            </button>
            <button
              type="button"
              className="checkInButton checkInButtonSecondary"
              onClick={handleScanNext}
              disabled={isSubmitting}
            >
              Scan again
            </button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="checkInPage">
      <section className="checkInCard checkInScanner">
        <h2 className="checkInTitle">Scan QR code</h2>
        <QrScannerModal
          inline
          isOpen
          errorMessage={error}
          onDetected={handleDetected}
        />
      </section>
      {/* Remove together with the mock in checkInService. */}
      <button type="button" className="checkInTestReset" onClick={handleClear}>
        {isCleared ? "Test check-ins cleared" : "Clear test check-ins"}
      </button>
    </div>
  );
}
